package com.sio.backend.auth;

import com.sio.backend.generics.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.apache.commons.lang3.NotImplementedException;
import org.springframework.http.ResponseCookie;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;

@RestController
@RequestMapping("/auth")
class AuthController {

    private final SecurityProperties.Cookie cookieProps;

    @PostMapping("/login")
    public ApiResponse<LoginResponseDTO> login(
            @Valid @RequestBody LoginRequestDTO req
    ){
        throw new NotImplementedException();
    }

    @PostMapping("refresh")
    public ApiResponse<LoginResponseDTO> refresh(
            HttpServletRequest req
    ){
        throw new NotImplementedException();
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(
            HttpServletRequest req
    ){
        throw new NotImplementedException();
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
