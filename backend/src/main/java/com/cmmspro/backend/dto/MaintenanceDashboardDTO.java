package com.cmmspro.backend.dto;

import java.time.LocalDate;

public interface MaintenanceDashboardDTO {
    Long getId();
    Long getAsset_id();
    String getTask_name();
    Integer getFrequency_days();
    LocalDate getLast_maintenance_date();
    LocalDate getNext_due_date();

    // The JSONB arrays cast to Strings for React
    String getParts_required();
    String getChecklist();

    // The Joined Fields from the Assets Table!
    String getAsset_name();
    String getTag_number();
}