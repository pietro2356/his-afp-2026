package com.sio.backend.auth;

import jakarta.validation.constraints.NotBlank;

public record LoginRequestDTO(
        @NotBlank(message = "Username non può essere vuoto")
        String username,
        @NotBlank(message = "Password non può essere vuota")
        String password
) {}
