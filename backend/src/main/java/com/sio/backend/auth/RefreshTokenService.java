package com.sio.backend.auth;

import lombok.Getter;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;


@Service
class RefreshTokenService {

    private final RefreshTokenRepository repo;
    @Getter
    private final long refreshTokenExpirationSeconds;

    public RefreshTokenService(
            RefreshTokenRepository repo,
            SecurityProperties secProp
    ){
        this.repo = repo;
        this.refreshTokenExpirationSeconds = secProp.jwt().refreshTokenExpirationMs() / 1000;
    }

    @Transactional
    public RefreshToken createInitialRefreshToken(User user){
        String tokenValue = UUID.randomUUID().toString();
        UUID familyId = UUID.randomUUID();
        Instant expiresAt = Instant.now().plusSeconds(refreshTokenExpirationSeconds);

        return repo.save(
                new RefreshToken(
                        tokenValue,
                        familyId,
                        user,
                        expiresAt
                )
        );
    }

    @Transactional
    public RefreshToken rotateToken(String rawToken){
        RefreshToken rtExisting = repo.findByTokenWithUser(rawToken)
                .orElseThrow(() -> new BadCredentialsException("Refresh Token non valido"));

        if (rtExisting.isRevoked()){
            repo.revokeAllByFamilyId(rtExisting.getFamilyId());
            throw new BadCredentialsException("Sessione invalidata per rilevato riutilizzo del token");
        }

        if (rtExisting.isExpired()){
            rtExisting.setRevoked(true);
            throw new BadCredentialsException("Sessione scaduta, effettuare nuovamente l'accesso");
        }

        User user = rtExisting.getUser();
        if (!user.isActive()){
            repo.revokeAllByUserId(user.getId());
            throw new DisabledException("Account disabilitato, contattare l'amministratore di sistema");
        }

        rtExisting.setRevoked(true);
        String nextTokenValue = UUID.randomUUID().toString();
        Instant nextExpire = Instant.now().plusSeconds(refreshTokenExpirationSeconds);

        return repo.save(
                new RefreshToken(
                        nextTokenValue,
                        rtExisting.getFamilyId(),
                        user,
                        nextExpire
                )
        );
    }

    @Transactional
    public void revokeToken(String rawToken){
        if (rawToken == null || rawToken.isBlank()) return;

        repo.findByTokenWithUser(rawToken)
                .ifPresent(rt -> repo.revokeAllByFamilyId(rt.getFamilyId()));
    }

}
