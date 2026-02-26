package com.cmmspro.backend.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Data
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Which department should see this?
    @Column(name = "department")
    private String department;

    // What does the alert say?
    @Column(name = "message")
    private String message;

    // Is it a PERMIT, DOCUMENT, or MAINTENANCE alert?
    @Column(name = "type")
    private String type;

    // Has the user clicked "Mark as Read"?
    @Column(name = "is_read")
    private boolean isRead = false;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}