package com.sio.backend.auth;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private JwtService jwtService;
    private JwtDecoder jwtDecoder;

    @BeforeEach
    void setUp() {
        byte[] rawKey = "0123456789abcdef0123456789abcdef".getBytes(StandardCharsets.UTF_8);
        SecretKey secretKey = new SecretKeySpec(rawKey, "HmacSHA256");

        NimbusJwtEncoder encoder = new NimbusJwtEncoder(new ImmutableSecret<>(secretKey));
        jwtDecoder = NimbusJwtDecoder.withSecretKey(secretKey)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();

        SecurityProperties props = new SecurityProperties(
                new SecurityProperties.Jwt("ignored-in-unit-test", 900_000L, 28_800_000L),
                new SecurityProperties.Cookie("sio_refresh", false, "Strict"),
                new SecurityProperties.Cors(List.of("http://localhost:4200"))
        );

        jwtService = new JwtService(encoder, props);
    }

    @Test
    @DisplayName("Genera un JWT HS256 valido con issuer, subject, role e scadenza coerenti")
    void generateAccessToken_containsExpectedClaimsAndExpiration() {
        User doctor = new User();
        ReflectionTestUtils.setField(doctor, "username", "medico");
        ReflectionTestUtils.setField(doctor, "role", UserRole.DOC);

        Instant before = Instant.now().minusSeconds(1);
        String token = jwtService.generateAccessToken(doctor);
        Jwt decoded = jwtDecoder.decode(token);

        assertThat(jwtService.getAccessTokenExpirationSeconds()).isEqualTo(900L);
        assertThat(decoded.getIssuer().toString()).isEqualTo("https://sio-backend.local");
        assertThat(decoded.getSubject()).isEqualTo("medico");
        assertThat(decoded.getClaimAsString("role")).isEqualTo("DOC");
        assertThat(decoded.getExpiresAt()).isBetween(before.plusSeconds(900), Instant.now().plusSeconds(901));
    }
}