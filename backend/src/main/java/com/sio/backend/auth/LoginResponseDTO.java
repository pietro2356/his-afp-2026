package com.sio.backend.auth;

import io.swagger.v3.oas.annotations.media.Schema;

public record LoginResponseDTO(
        @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
        String accessToken,

        @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
        long expiresIn,

        @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
        String username,

        @Schema(requiredMode = Schema.RequiredMode.REQUIRED)
        UserRole role
) {}
