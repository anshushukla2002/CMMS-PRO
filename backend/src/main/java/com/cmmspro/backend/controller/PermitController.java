package com.cmmspro.backend.controller;

import com.cmmspro.backend.model.WorkPermit;
import com.cmmspro.backend.service.WorkPermitService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/permits")
@CrossOrigin(origins = "*")
public class PermitController {

    @Autowired
    private WorkPermitService permitService;

    @Autowired
    private com.cmmspro.backend.repository.NotificationRepository notificationRepository;

    @Autowired
    private com.cmmspro.backend.repository.WorkPermitRepository permitRepository;

    // --- NEW: WE NEED THE ASSET REPOSITORY TO FIND THE ASSET'S DEPARTMENT! ---
    @Autowired
    private com.cmmspro.backend.repository.AssetRepository assetRepository;

    // --- UPGRADED HELPER: NOW IT FINDS THE ASSET AND NOTIFIES ITS DEPARTMENT ---
    private void sendPermitAlert(Long assetId, String permitId, String message) {
        try {
            if (assetId == null) return;

            // 1. Find the Asset
            assetRepository.findById(assetId).ifPresent(asset -> {
                String dept = asset.getDepartment();

                // 2. Send Notification to that Asset's Department
                if (dept != null && !dept.trim().isEmpty()) {
                    com.cmmspro.backend.model.Notification notif = new com.cmmspro.backend.model.Notification();
                    notif.setDepartment(dept.trim());
                    notif.setType("PERMIT");
                    notif.setMessage("Permit #" + permitId + " (" + asset.getName() + "): " + message);
                    notificationRepository.save(notif);
                }
            });
        } catch (Exception e) {
            System.out.println("Failed to send permit notification: " + e.getMessage());
        }
    }

    // 1. CREATE PERMIT
    @PostMapping
    public ResponseEntity<?> createPermit(@RequestBody WorkPermit permit) {
        try {
            WorkPermit newPermit = permitService.createPermit(permit);

            // TRIGGER 1: Requested
            sendPermitAlert(newPermit.getAssetId(), String.valueOf(newPermit.getId()), "New permit requested. Pending Safety Clearance.");

            return ResponseEntity.ok(Map.of(
                    "message", "Permit Requested",
                    "permit", newPermit
            ));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // 2. GET ALL PERMITS
    @GetMapping("/all")
    public ResponseEntity<?> getAllPermits() {
        try {
            return ResponseEntity.ok(permitService.getAllPermits());
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // 3. GET SINGLE PERMIT
    @GetMapping("/{id}")
    public ResponseEntity<?> getPermitById(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(permitService.getPermitById(id));
        } catch (Exception e) {
            return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
        }
    }

    // 4. GET ASSET PERMITS
    @GetMapping("/asset/{assetId}")
    public ResponseEntity<?> getAssetPermits(@PathVariable Long assetId) {
        try {
            return ResponseEntity.ok(permitService.getAssetPermits(assetId));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // 5. UPDATE STATUS (Triggers Notifications on Safety Approval & Start)
    @PutMapping("/status/{id}")
    public ResponseEntity<?> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        try {
            permitService.updateStatus(id, payload);

            // TRIGGER 2: Status Changes
            try {
                permitRepository.findById(id).ifPresent(permit -> {
                    String newStatus = payload.get("status");
                    if ("APPROVED".equalsIgnoreCase(newStatus)) {
                        sendPermitAlert(permit.getAssetId(), String.valueOf(id), "Safety clearance granted! Work can begin.");
                    } else if ("ACTIVE".equalsIgnoreCase(newStatus)) {
                        sendPermitAlert(permit.getAssetId(), String.valueOf(id), "Work has officially started.");
                    } else if ("COMPLETED".equalsIgnoreCase(newStatus)) {
                        sendPermitAlert(permit.getAssetId(), String.valueOf(id), "Work completed and permit closed.");
                    } else if ("REJECTED".equalsIgnoreCase(newStatus)) {
                        sendPermitAlert(permit.getAssetId(), String.valueOf(id), "Permit was REJECTED by Safety.");
                    }
                });
            } catch (Exception ex) {
                System.out.println("Notification trigger failed: " + ex.getMessage());
            }

            return ResponseEntity.ok(Map.of("message", "Status Updated Successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // 6. CLOSE PERMIT
    @PutMapping("/{id}/close")
    public ResponseEntity<?> closePermit(@PathVariable Long id) {
        try {
            permitService.closePermit(id);

            // TRIGGER 3: Closed
            try {
                permitRepository.findById(id).ifPresent(permit -> {
                    sendPermitAlert(permit.getAssetId(), String.valueOf(id), "Permit has been permanently closed.");
                });
            } catch (Exception ex) {
                System.out.println("Notification trigger failed: " + ex.getMessage());
            }

            return ResponseEntity.ok(Map.of("message", "Permit Closed"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // 7. DELETE PERMIT
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deletePermit(@PathVariable Long id) {
        try {
            permitService.deletePermit(id);
            return ResponseEntity.ok(Map.of("message", "Permit Deleted Successfully"));
        } catch (RuntimeException e) {
            return ResponseEntity.status(403).body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }
}