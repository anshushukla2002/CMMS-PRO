package com.cmmspro.backend.dto;

import java.time.LocalDateTime;

// This acts like your Node.js SQL JOIN response
public interface WorkPermitDashboardDTO {
    Long getId();
    Long getAsset_id();
    String getAsset_name();  // From Asset table
    String getTag_number();  // From Asset table

    String getDescription();
    String getPriority();
    String getReceiver_name();
    String getReceiver_department();
    String getIssued_by();
    String getIssuer_department();
    String getStatus();
    String getCurrent_step();
    String getRemarks();

    String getNature_of_work();
    String getHazards();
    String getControls();
    String getPpe();

    LocalDateTime getCreated_at();
    LocalDateTime getValid_from();
    LocalDateTime getValid_to();
    LocalDateTime getSafety_approved_at();
    LocalDateTime getWork_started_at(); // Exposing the new field
    LocalDateTime getWork_completed_at();
}