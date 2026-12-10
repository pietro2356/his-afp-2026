package com.sio.backend.auth;

import lombok.Getter;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
class JwtService {
    private final JwtEncoder jwtEncoder;

    @Getter
    private final long accessTokenExpirationSeconds;

    public JwtService(
            JwtEncoder jwtEncoder,
            SecurityProperties secProp
    ){
        this.jwtEncoder = jwtEncoder;
        this.accessTokenExpirationSeconds = secProp.jwt().accessTokenExpirationMs() / 1000;
    }

    public String generateAccessToken(User user){
        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("https://sio-backend.local")
                .issuedAt(now)
                .expiresAt(now.plusSeconds(accessTokenExpirationSeconds))
                .subject(user.getUsername())
                .claim("role", user.getRole().name())
                .build();

        JwsHeader jwsHeader = JwsHeader.with(MacAlgorithm.HS256).build();

        return jwtEncoder.encode(JwtEncoderParameters.from(jwsHeader, claims)).getTokenValue();
    }
}
