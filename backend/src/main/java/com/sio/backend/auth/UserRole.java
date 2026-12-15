package com.sio.backend.auth;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(enumAsRef = true, description = "Ruolo operativo dell'utente")
public enum UserRole {
    DOC,
    INF,
    AMM,
}
