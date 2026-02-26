package com.cmmspro.backend.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "work_permits")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class WorkPermit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // The @JsonProperty maps the React JSON string directly to this Java variable
    @JsonProperty("asset_id")
    @Column(name = "asset_id", nullable = false)
    private Long assetId;

    private String description;
    private String priority;

    @JsonProperty("receiver_name")
    @Column(name = "receiver_name")
    private String receiverName;

    @JsonProperty("receiver_department")
    @Column(name = "receiver_department")
    private String receiverDepartment;

    @JsonProperty("issued_by")
    @Column(name = "issued_by")
    private String issuedBy;

    @JsonProperty("issuer_department")
    @Column(name = "issuer_department")
    private String issuerDepartment;

    private String status = "OPEN";

    @JsonProperty("current_step")
    @Column(name = "current_step")
    private String currentStep = "OPEN";

    @Column(columnDefinition = "TEXT")
    private String remarks;

    // --- ARRAYS ---
    @JsonProperty("nature_of_work")
    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "nature_of_work", columnDefinition = "text[]")
    private List<String> natureOfWork;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(columnDefinition = "text[]")
    private List<String> hazards;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(columnDefinition = "text[]")
    private List<String> controls;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(columnDefinition = "text[]")
    private List<String> ppe;

    // --- TIMESTAMPS ---
    @JsonProperty("created_at")
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @JsonProperty("valid_from")
    @Column(name = "valid_from")
    private LocalDateTime validFrom;

    @JsonProperty("valid_to")
    @Column(name = "valid_to")
    private LocalDateTime validTo;

    @JsonProperty("safety_approved_at")
    @Column(name = "safety_approved_at")
    private LocalDateTime safetyApprovedAt;

    @JsonProperty("work_started_at")
    @Column(name = "work_started_at")
    private LocalDateTime workStartedAt;

    @JsonProperty("work_completed_at")
    @Column(name = "work_completed_at")
    private LocalDateTime workCompletedAt;
}