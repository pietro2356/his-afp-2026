package com.sio.backend.auth;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTest {

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    private RefreshTokenService refreshTokenService;

    @BeforeEach
    void setUp() {
        SecurityProperties props = new SecurityProperties(
                new SecurityProperties.Jwt("test-secret", 900_000L, 28_800_000L),
                new SecurityProperties.Cookie("sio_refresh", false, "Strict"),
                new SecurityProperties.Cors(List.of("http://localhost:4200"))
        );
        refreshTokenService = new RefreshTokenService(refreshTokenRepository, props);
    }

    @Test
    @DisplayName("createInitialToken crea un token attivo con nuova familyId")
    void createInitialToken_savesValidToken() {
        User nurse = buildUser(1, "infermiere", UserRole.INF, true);
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(inv -> inv.getArgument(0));

        RefreshToken created = refreshTokenService.createInitialToken(nurse);

        assertThat(created.getToken()).isNotBlank();
        assertThat(created.getFamilyId()).isNotNull();
        assertThat(created.getUser()).isEqualTo(nurse);
        assertThat(created.isRevoked()).isFalse();
        assertThat(created.isExpired()).isFalse();
    }

    @Test
    @DisplayName("rotateToken valido revoca il vecchio token ed emette il successore nella stessa familyId")
    void rotateToken_validToken_rotatesInSameFamily() {
        User nurse = buildUser(1, "infermiere", UserRole.INF, true);
        UUID familyId = UUID.randomUUID();
        RefreshToken existing = new RefreshToken("old-token", familyId, nurse, Instant.now().plusSeconds(3600));

        when(refreshTokenRepository.findByTokenWithUser("old-token")).thenReturn(Optional.of(existing));
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(inv -> inv.getArgument(0));

        RefreshToken next = refreshTokenService.rotateToken("old-token");

        assertThat(existing.isRevoked()).isTrue();
        assertThat(next.getToken()).isNotEqualTo("old-token");
        assertThat(next.getFamilyId()).isEqualTo(familyId);
        assertThat(next.isRevoked()).isFalse();
    }

    @Test
    @DisplayName("Reuse Detection: token già revocato invalida l'intera familyId e lancia BadCredentialsException")
    void rotateToken_revokedToken_revokesFamilyAndThrows() {
        User nurse = buildUser(1, "infermiere", UserRole.INF, true);
        UUID familyId = UUID.randomUUID();
        RefreshToken compromised = new RefreshToken("stolen-token", familyId, nurse, Instant.now().plusSeconds(3600));
        compromised.setRevoked(true);

        when(refreshTokenRepository.findByTokenWithUser("stolen-token")).thenReturn(Optional.of(compromised));

        assertThatThrownBy(() -> refreshTokenService.rotateToken("stolen-token"))
                .isInstanceOf(BadCredentialsException.class);

        verify(refreshTokenRepository).revokeAllByFamilyId(familyId);
        verify(refreshTokenRepository, never()).save(any());
    }

    @Test
    @DisplayName("Utente disattivato (is_active = false) revoca tutti i suoi token e lancia DisabledException")
    void rotateToken_disabledUser_revokesAllUserTokensAndThrows() {
        User disabledNurse = buildUser(7, "infermiere", UserRole.INF, false);
        RefreshToken existing = new RefreshToken("valid-token", UUID.randomUUID(), disabledNurse, Instant.now().plusSeconds(3600));

        when(refreshTokenRepository.findByTokenWithUser("valid-token")).thenReturn(Optional.of(existing));

        assertThatThrownBy(() -> refreshTokenService.rotateToken("valid-token"))
                .isInstanceOf(DisabledException.class);

        verify(refreshTokenRepository).revokeAllByUserId(7);
        verify(refreshTokenRepository, never()).save(any());
    }

    @Test
    @DisplayName("revokeToken invalida l'intera catena familyId al logout")
    void revokeToken_revokesFamily() {
        User nurse = buildUser(1, "infermiere", UserRole.INF, true);
        UUID familyId = UUID.randomUUID();
        RefreshToken existing = new RefreshToken("logout-token", familyId, nurse, Instant.now().plusSeconds(3600));

        when(refreshTokenRepository.findByTokenWithUser("logout-token")).thenReturn(Optional.of(existing));

        refreshTokenService.revokeToken("logout-token");

        verify(refreshTokenRepository).revokeAllByFamilyId(familyId);
    }

    private User buildUser(Integer id, String username, UserRole role, boolean active) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", id);
        ReflectionTestUtils.setField(user, "username", username);
        ReflectionTestUtils.setField(user, "role", role);
        ReflectionTestUtils.setField(user, "active", active);
        return user;
    }
}