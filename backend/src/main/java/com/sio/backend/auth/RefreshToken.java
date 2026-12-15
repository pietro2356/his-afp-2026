package com.sio.backend.auth;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;

import java.time.Instant;
import java.util.UUID;

@Entity
@Getter
@Setter
@Table(name = "refresh_tokens")
public class RefreshToken {
    @ColumnDefault("CURRENT_TIMESTAMP")
    @Column(name = "created_at")
    private Instant createdAt;

    @NotNull
    @ColumnDefault("false")
    @Column(name = "revoked", nullable = false)
    private boolean revoked;

    @NotNull
    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
//    @OnDelete(action = OnDeleteAction.CASCADE)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @NotNull
    @Column(name = "family_id", nullable = false)
    private UUID familyId;

    @Size(max = 128)
    @NotNull
    @Column(name = "token", nullable = false, length = 128)
    private String token;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Integer id;

    @PrePersist
    protected void onCreate(){
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }

    public RefreshToken(){}

    public RefreshToken(String token, UUID familyId, User user, Instant expiresAt){
        this.token = token;
        this.familyId = familyId;
        this.user = user;
        this.expiresAt = expiresAt;
    }

    public boolean isExpired(){
        return Instant.now().isAfter(expiresAt);
    }
}
