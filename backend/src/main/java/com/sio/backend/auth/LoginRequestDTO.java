package com.sio.backend.auth;

import jakarta.validation.constraints.NotBlank;

public record LoginRequestDTO(
        @NotBlank(message = "Username obbligatorio")
        String username,

        @NotBlank(message = "Password obbligatoria")
        String password
){}