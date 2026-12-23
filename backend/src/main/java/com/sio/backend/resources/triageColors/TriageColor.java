package com.sio.backend.resources.triageColors;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;

import java.time.Instant;

@Getter
@Setter
@Entity
@Table(name = "triage_colors")
public class TriageColor {
    @ColumnDefault("CURRENT_TIMESTAMP")
    @Column(name = "created_at")
    private Instant createdAt;

    @Size(max = 7)
    @NotNull
    @Column(name = "hex_value", nullable = false, length = 7)
    private String hexValue;

    @NotNull
    @Column(name = "priority", nullable = false)
    private Integer priority;

    @Size(max = 50)
    @NotNull
    @Column(name = "display_name", nullable = false, length = 50)
    private String displayName;

    @Id
    @Size(max = 20)
    @Column(name = "code", nullable = false, length = 20)
    private String code;

    @PrePersist
    protected void onCreate(){
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }
}
