package com.cmmspro.backend.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "asset_documents")
@Data
public class AssetDocument {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonProperty("asset_id")
    @Column(name = "asset_id")
    private Long assetId;

    @JsonProperty("file_name")
    @Column(name = "file_name")
    private String fileName;

    @JsonProperty("file_path")
    @Column(name = "file_path")
    private String filePath;

    @JsonProperty("file_type")
    @Column(name = "file_type")
    private String fileType;

    @JsonProperty("uploaded_by")
    @Column(name = "uploaded_by")
    private Long uploadedBy;

    private String visibility = "ALL";

    // FIX: Tell Hibernate this is a PostgreSQL array!
    @JsonProperty("allowed_users")
    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "allowed_users", columnDefinition = "integer[]")
    private List<Long> allowedUsers;

    @JsonProperty("created_at")
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}