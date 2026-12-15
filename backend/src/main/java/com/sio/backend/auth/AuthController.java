package com.sio.backend.auth;

import com.sio.backend.generics.ApiResponse;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.apache.commons.lang3.NotImplementedException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.util.WebUtils;

@RestController
@RequestMapping("/auth")
class AuthController {

    private final AuthenticationManager authenticationManager;
    private final SecurityProperties.Cookie cookieProps;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;

    public AuthController(
            AuthenticationManager authenticationManager,
            SecurityProperties secProp,
            JwtService jwtService,
            RefreshTokenService refreshTokenService
    ){
        this.authenticationManager = authenticationManager;
        this.cookieProps = secProp.cookie();
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
    }



    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponseDTO>> login(
            @Valid @RequestBody LoginRequestDTO req
    ){
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        req.username().trim(),
                        req.password()
                )
        );

        User user = (User)auth.getPrincipal();
        String accessToken = jwtService.generateAccessToken(user);
        RefreshToken refreshToken = refreshTokenService.createInitialRefreshToken(user);

        ResponseCookie cookie = buildRefreshCookie(
                refreshToken.getToken(),
                refreshTokenService.getRefreshTokenExpirationSeconds()
        );

        LoginResponseDTO resDTO = new LoginResponseDTO(
                accessToken,
                jwtService.getAccessTokenExpirationSeconds(),
                user.getUsername(),
                user.getRole()
        );

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(ApiResponse.success(resDTO));
    }

    @PostMapping("refresh")
    public ResponseEntity<ApiResponse<LoginResponseDTO>> refresh(
            HttpServletRequest req
    ){
        String rawRefreshToken = extractRefreshTokenFromCookie(req);
        if (rawRefreshToken == null || rawRefreshToken.isEmpty()){
            throw new BadCredentialsException("Cookie di refresh mancante");
        }

        RefreshToken rotated = refreshTokenService.rotateToken(rawRefreshToken);

        User user = rotated.getUser();
        String newAccessToken = jwtService.generateAccessToken(user);

        ResponseCookie cookie = buildRefreshCookie(
                rotated.getToken(),
                refreshTokenService.getRefreshTokenExpirationSeconds()
        );

        LoginResponseDTO resDTO = new LoginResponseDTO(
                newAccessToken,
                jwtService.getAccessTokenExpirationSeconds(),
                user.getUsername(),
                user.getRole()
        );

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(ApiResponse.success(resDTO));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            HttpServletRequest req
    ){
        String rawRefreshToken = extractRefreshTokenFromCookie(req);

        refreshTokenService.revokeToken(rawRefreshToken);

        ResponseCookie emptyCookie = buildRefreshCookie("", 0);

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, emptyCookie.toString())
                .body(ApiResponse.success(null));
    }

    private String extractRefreshTokenFromCookie(HttpServletRequest req){
        Cookie cookie = WebUtils.getCookie(req, cookieProps.name());
        return cookie != null ? cookie.getValue() : null;
    }

    private ResponseCookie buildRefreshCookie(String value, long maxAgeSec){
        return ResponseCookie.from(cookieProps.name(), value)
                .httpOnly(true)
                .secure(cookieProps.secure())
                .sameSite(cookieProps.sameSite())
                .path("/auth")
                .maxAge(maxAgeSec)
                .build();
    }
}
