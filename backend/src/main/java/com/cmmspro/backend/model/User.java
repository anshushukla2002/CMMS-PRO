package com.cmmspro.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String username;

    // @JsonIgnore prevents the hashed password from ever being sent to the React frontend
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @Column(name = "password_hash")
    private String password;

    @JsonProperty("full_name")
    @Column(name = "full_name")
    private String fullName;

    private String role;
    private String department;

    @JsonProperty("is_active")
    @Column(name = "is_active")
    private Boolean isActive = true;

    // --- PERMISSION MATRIX ---
    @JsonProperty("perm_add_assets")
    private Boolean permAddAssets = false;

    @JsonProperty("perm_all_notifications")
    @Column(name = "perm_all_notifications")
    private Boolean permAllNotifications;

    @JsonProperty("perm_import_assets")
    private Boolean permImportAssets = false;

    @JsonProperty("perm_upload_docs")
    private Boolean permUploadDocs = false;

    @JsonProperty("perm_manage_users")
    private Boolean permManageUsers = false;

    @JsonProperty("perm_view_all")
    private Boolean permViewAll = false;

    @JsonProperty("perm_request_permit")
    private Boolean permRequestPermit = false;

    @JsonProperty("perm_approve_safety")
    private Boolean permApproveSafety = false;

    @JsonProperty("perm_start_work")
    private Boolean permStartWork = false;

    @JsonProperty("perm_perform_maintenance")
    private Boolean permPerformMaintenance = false;

    @JsonProperty("perm_perform_maintenance_other")
    private Boolean permPerformMaintenanceOther = false;

    // --- THE MISSING FIELDS ---
    @JsonProperty("perm_edit_assets")
    @Column(name = "perm_edit_assets")
    private Boolean permEditAssets = false;

    @JsonProperty("perm_delete_assets")
    @Column(name = "perm_delete_assets")
    private Boolean permDeleteAssets = false;
}