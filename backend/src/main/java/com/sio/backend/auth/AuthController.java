package com.sio.backend.auth;

import com.sio.backend.generics.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping(path = "/auth", produces = MediaType.APPLICATION_JSON_VALUE)
public class AuthController{

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final String cookieName;
    private final boolean cookieSecure;
    private final String cookieSameSite;

    public AuthController(
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            RefreshTokenService refreshTokenService,
            @Value("${sio.security.cookie.name}") String cookieName,
            @Value("${sio.security.cookie.secure}") boolean cookieSecure,
            @Value("${sio.security.cookie.same-site}") String cookieSameSite
    ){
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.cookieName = cookieName;
        this.cookieSecure = cookieSecure;
        this.cookieSameSite = cookieSameSite;
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponseDTO>> login(@Valid @RequestBody LoginRequestDTO request) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.username().trim(), request.password())
        );

        User user = (User) auth.getPrincipal();
        String accessToken = jwtService.generateAccessToken(user);
        RefreshToken refreshToken = refreshTokenService.createInitialToken(user);

        ResponseCookie cookie = buildRefreshCookie(
                refreshToken.getToken(),
                refreshTokenService.getRefreshTokenMaxAgeSeconds()
        );

        LoginResponseDTO dto = new LoginResponseDTO(
                accessToken,
                jwtService.getAccessTokenExpirationSeconds(),
                user.getUsername(),
                user.getRole()
        );

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(ApiResponse.success(dto));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<LoginResponseDTO>> refresh(
            @CookieValue(name = "${sio.security.cookie.name}", required = false) String rawRefreshToken
    ) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new BadCredentialsException("Cookie di refresh mancante");
        }

        RefreshToken rotated = refreshTokenService.rotateToken(rawRefreshToken);
        User user = rotated.getUser();
        String newAccessToken = jwtService.generateAccessToken(user);

        ResponseCookie cookie = buildRefreshCookie(
                rotated.getToken(),
                refreshTokenService.getRefreshTokenMaxAgeSeconds()
        );

        LoginResponseDTO dto = new LoginResponseDTO(
                newAccessToken,
                jwtService.getAccessTokenExpirationSeconds(),
                user.getUsername(),
                user.getRole()
        );

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(ApiResponse.success(dto));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            @CookieValue(name = "${sio.security.cookie.name}", required = false) String rawRefreshToken
    ) {
        refreshTokenService.revokeToken(rawRefreshToken);
        ResponseCookie clearedCookie = buildRefreshCookie("", 0);

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, clearedCookie.toString())
                .body(ApiResponse.success(null));
    }

    private ResponseCookie buildRefreshCookie(String value, long maxAgeSeconds){
        return ResponseCookie.from(cookieName, value)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path("/auth")
                .maxAge(maxAgeSeconds)
                .build();
    }
}