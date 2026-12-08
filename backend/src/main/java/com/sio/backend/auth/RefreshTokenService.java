package com.sio.backend.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
public class RefreshTokenService{

    private final RefreshTokenRepository refreshTokenRepository;
    private final long refreshTokenExpirationMs;

    public RefreshTokenService(
            RefreshTokenRepository refreshTokenRepository,
            @Value("${sio.security.jwt.refresh-token-expiration-ms}") long refreshTokenExpirationMs
    ){
        this.refreshTokenRepository = refreshTokenRepository;
        this.refreshTokenExpirationMs = refreshTokenExpirationMs;
    }

    @Transactional
    public RefreshToken createInitialToken(User user){
        String tokenValue = UUID.randomUUID().toString();
        UUID familyId = UUID.randomUUID();
        Instant expiresAt = Instant.now().plusMillis(refreshTokenExpirationMs);

        return refreshTokenRepository.save(new RefreshToken(tokenValue, familyId, user, expiresAt));
    }

    @Transactional
    public RefreshToken rotateToken(String rawToken){
        RefreshToken existing = refreshTokenRepository.findByTokenWithUser(rawToken)
                .orElseThrow(() -> new BadCredentialsException("Refresh token non valido"));

        // Reuse Detection: un token già ruotato è stato riutilizzato -> compromissione della catena
        if (existing.isRevoked()) {
            refreshTokenRepository.revokeAllByFamilyId(existing.getFamilyId());
            throw new BadCredentialsException("Sessione invalidata per rilevato riutilizzo del token");
        }

        if (existing.isExpired()) {
            existing.setRevoked(true);
            throw new BadCredentialsException("Sessione scaduta, rieffettuare l'accesso");
        }

        User user = existing.getUser();
        if (!user.isActive()) {
            refreshTokenRepository.revokeAllByUserId(user.getId());
            throw new DisabledException("Utenza disabilitata");
        }

        // Invalida il vecchio token ed emette il successore nella stessa familyId
        existing.setRevoked(true);
        String nextTokenValue = UUID.randomUUID().toString();
        Instant nextExpiry = Instant.now().plusMillis(refreshTokenExpirationMs);

        return refreshTokenRepository.save(
                new RefreshToken(nextTokenValue, existing.getFamilyId(), user, nextExpiry)
        );
    }

    @Transactional
    public void revokeToken(String rawToken){
        if (rawToken == null || rawToken.isBlank()) return;
        refreshTokenRepository.findByTokenWithUser(rawToken)
                .ifPresent(rt -> refreshTokenRepository.revokeAllByFamilyId(rt.getFamilyId()));
    }

    public long getRefreshTokenMaxAgeSeconds(){
        return refreshTokenExpirationMs / 1000;
    }
}