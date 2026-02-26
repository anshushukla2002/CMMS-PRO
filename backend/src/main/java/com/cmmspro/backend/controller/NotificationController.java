package com.cmmspro.backend.controller;

import com.cmmspro.backend.model.Notification;
import com.cmmspro.backend.repository.NotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "*")
public class NotificationController {

    @Autowired
    private NotificationRepository notificationRepository;

    // 1. Fetch unread notifications for the logged-in user's department
    @GetMapping
    public List<Notification> getUnreadNotifications(@RequestParam String department) {
        // IF God-Mode is active, fetch everything!
        if ("ALL".equalsIgnoreCase(department)) {
            return notificationRepository.findByIsReadFalseOrderByCreatedAtDesc();
        }
        // Otherwise, just fetch the specific department
        return notificationRepository.findByDepartmentAndIsReadFalseOrderByCreatedAtDesc(department);
    }

    // 2. Mark a notification as read so it disappears from the bell
    @PostMapping("/{id}/read")
    public ResponseEntity<?> markAsRead(@PathVariable Long id) {
        notificationRepository.findById(id).ifPresent(notification -> {
            notification.setRead(true);
            notificationRepository.save(notification);
        });
        return ResponseEntity.ok().build();
    }
}