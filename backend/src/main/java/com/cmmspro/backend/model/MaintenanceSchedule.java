package com.cmmspro.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "maintenance_schedules")
@Data
public class MaintenanceSchedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonProperty("asset_id")
    @Column(name = "asset_id")
    private Long assetId;

    @JsonProperty("task_name")
    @Column(name = "task_name")
    private String taskName;

    @JsonProperty("frequency_days")
    @Column(name = "frequency_days")
    private Integer frequencyDays;

    @JsonProperty("last_maintenance_date")
    @Column(name = "last_maintenance_date")
    private LocalDate lastMaintenanceDate;

    @JsonProperty("next_due_date")
    @Column(name = "next_due_date")
    private LocalDate nextDueDate;

    @JsonProperty("performed_by")
    @Column(name = "performed_by")
    private String performedBy;

    // Hibernate saves to PostgreSQL as JSONB, but we hide this native object from the frontend
    @JsonIgnore
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "parts_required", columnDefinition = "jsonb")
    private JsonNode partsRequired;

    // Instead, Jackson sends this exact String format to React, perfectly mimicking Node.js
    @JsonProperty("parts_required")
    public String getPartsRequiredString() {
        return partsRequired != null ? partsRequired.toString() : "[]";
    }

    // Hibernate saves to PostgreSQL as JSONB, but we hide it
    @JsonIgnore
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private JsonNode checklist;

    // Jackson sends this exact String format to React
    @JsonProperty("checklist")
    public String getChecklistString() {
        return checklist != null ? checklist.toString() : "[]";
    }

    @JsonProperty("created_at")
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}