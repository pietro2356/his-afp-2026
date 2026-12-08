package com.sio.backend.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.util.List;

@Validated
@ConfigurationProperties(prefix = "sio.security")
public record SecurityProperties(
        @NotNull @Valid Jwt jwt,
        @NotNull @Valid Cookie cookie,
        @NotNull @Valid Cors cors
) {
    public record Jwt(
            @NotBlank String secretKey,
            @Positive long accessTokenExpirationMs,
            @Positive long refreshTokenExpirationMs
    ) {}

    public record Cookie(
            @NotBlank String name,
            boolean secure,
            @NotBlank String sameSite
    ) {}

    public record Cors(
            @NotEmpty List<String> allowedOrigins
    ) {}
}