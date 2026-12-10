package com.sio.backend.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;
import java.util.UUID;

interface RefreshTokenRepository extends JpaRepository<RefreshToken, Integer> {

    @Query("SELECT rt FROM RefreshToken rt JOIN FETCH rt.user WHERE rt.token = :token")
    Optional<RefreshToken> findByTokenWithUser(String token);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update RefreshToken rt " +
            "set rt.revoked = true " +
            "where rt.familyId = :familyId"
    )
    void revokeAllByFamilyId(UUID familyId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update RefreshToken rt " +
            "set rt.revoked = true " +
            "where rt.user.id = :userId"
    )
    void revokeAllByUserId(Integer userId);
}
