package com.cmmspro.backend.controller;

import com.cmmspro.backend.model.Asset;
import com.cmmspro.backend.model.MaintenanceSchedule;
import com.cmmspro.backend.model.User;
import com.cmmspro.backend.repository.AssetRepository;
import com.cmmspro.backend.repository.MaintenanceScheduleRepository;
import com.cmmspro.backend.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import com.cmmspro.backend.repository.NotificationRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/assets")
public class AssetMaintenanceController {

    @Autowired
    private MaintenanceScheduleRepository maintenanceRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private AssetRepository assetRepository;

    @Autowired
    private UserRepository userRepository;

    private User getLoggedInUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username).orElseThrow(() -> new RuntimeException("User not found"));
    }

    @GetMapping("/{id}/maintenance")
    public ResponseEntity<?> getMaintenance(@PathVariable Long id) {
        try {
            List<MaintenanceSchedule> schedules = maintenanceRepository.findByAssetIdOrderByNextDueDateAsc(id);
            return ResponseEntity.ok(schedules);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/maintenance")
    public ResponseEntity<?> addMaintenance(@PathVariable Long id, @RequestBody Map<String, Object> payload) {
        try {
            User user = getLoggedInUser();
            Asset asset = assetRepository.findById(id).orElseThrow(() -> new RuntimeException("Asset not found"));

            boolean isSuper = List.of("SuperAdmin", "Unit Head", "Admin", "Administrator").contains(user.getRole());
            boolean hasPerm = Boolean.TRUE.equals(user.getPermAddAssets());
            boolean sameDept = asset.getDepartment() != null && asset.getDepartment().equals(user.getDepartment());

            if (!isSuper && (!hasPerm || !sameDept)) {
                return ResponseEntity.status(403).body(Map.of("error", "Access Denied"));
            }

            MaintenanceSchedule schedule = new MaintenanceSchedule();
            schedule.setAssetId(id);
            schedule.setTaskName(String.valueOf(payload.get("task_name")));

            Integer freqDays = Integer.valueOf(payload.get("frequency_days").toString());
            schedule.setFrequencyDays(freqDays);

            LocalDate lastDate = LocalDate.parse(String.valueOf(payload.get("last_maintenance_date")));
            schedule.setLastMaintenanceDate(lastDate);
            schedule.setNextDueDate(lastDate.plusDays(freqDays));

            // --- THE JSON NODE PARSER ---
            ObjectMapper mapper = new ObjectMapper();

            Object partsRaw = payload.get("parts_required");
            if (partsRaw instanceof String) {
                schedule.setPartsRequired(mapper.readTree((String) partsRaw));
            } else if (partsRaw != null) {
                schedule.setPartsRequired(mapper.valueToTree(partsRaw));
            } else {
                schedule.setPartsRequired(mapper.createArrayNode());
            }

            Object checklistRaw = payload.get("checklist");
            if (checklistRaw instanceof String) {
                schedule.setChecklist(mapper.readTree((String) checklistRaw));
            } else if (checklistRaw != null) {
                schedule.setChecklist(mapper.valueToTree(checklistRaw));
            } else {
                schedule.setChecklist(mapper.createArrayNode());
            }

            // --- NEW: SEND NOTIFICATION TO THE ASSET'S DEPARTMENT ---
            try {
                com.cmmspro.backend.model.Notification notif = new com.cmmspro.backend.model.Notification();
                notif.setDepartment(asset.getDepartment());
                notif.setType("MAINTENANCE");
                notif.setMessage("New schedule created for " + asset.getName() + " (" + asset.getTagNumber() + "): " + payload.get("task_name"));
                notificationRepository.save(notif);
            } catch (Exception e) {
                System.out.println("Failed to send notification.");
            }
            MaintenanceSchedule saved = maintenanceRepository.save(schedule);
            return ResponseEntity.ok(saved);

        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }
    @PostMapping("/maintenance/{itemId}/perform")
    public ResponseEntity<?> updateMaintenance(@PathVariable Long itemId, @RequestBody(required = false) Map<String, Object> payload) {
        try {
            System.out.println("\n--- TRIGGERED: MARK MAINTENANCE DONE ---");
            System.out.println("Task ID: " + itemId);
            System.out.println("Payload Received: " + payload);

            User user = getLoggedInUser();
            System.out.println("User: " + user.getUsername() + " | Dept: '" + user.getDepartment() + "'");

            // 1. Fetch the schedule AND the parent asset
            MaintenanceSchedule schedule = maintenanceRepository.findById(itemId)
                    .orElseThrow(() -> new RuntimeException("Maintenance task not found in database"));

            Asset asset = assetRepository.findById(schedule.getAssetId())
                    .orElseThrow(() -> new RuntimeException("Parent Asset not found in database"));

            System.out.println("Asset Dept: '" + asset.getDepartment() + "'");

            // 2. BULLETPROOF PERMISSION VARIABLES
            boolean isSuper = "SuperAdmin".equalsIgnoreCase(user.getRole()) || "Admin".equalsIgnoreCase(user.getRole());
            boolean canDoOwn = Boolean.TRUE.equals(user.getPermPerformMaintenance());
            boolean canDoOther = Boolean.TRUE.equals(user.getPermPerformMaintenanceOther());

            // FIX: .trim() removes accidental invisible spaces from the database!
            String uDept = user.getDepartment() != null ? user.getDepartment().trim() : "";
            String aDept = asset.getDepartment() != null ? asset.getDepartment().trim() : "";
            boolean isSameDept = !uDept.isEmpty() && uDept.equalsIgnoreCase(aDept);

            System.out.println("Is Same Dept?: " + isSameDept);
            System.out.println("Has 'Own Dept' Permission?: " + canDoOwn);
            System.out.println("Has 'Other Dept' Permission?: " + canDoOther);

            // 3. THE PERMISSION MATRIX LOGIC
            if (!isSuper) {
                if (isSameDept && !canDoOwn) {
                    throw new RuntimeException("Access Denied: You lack permission to perform maintenance in your department.");
                }
                if (!isSameDept && !canDoOther) {
                    throw new RuntimeException("Access Denied: You lack permission to perform maintenance in other departments.");
                }
            }

            // 4. UPDATE THE SCHEDULE
            LocalDate today = LocalDate.now();
            schedule.setLastMaintenanceDate(today);

            // Prevent NullPointerException if Frequency Days is missing
            int freq = schedule.getFrequencyDays() != null ? schedule.getFrequencyDays() : 0;
            schedule.setNextDueDate(today.plusDays(freq));

            // NEW: Record exactly who performed the job
            schedule.setPerformedBy(user.getFullName() != null && !user.getFullName().trim().isEmpty() ? user.getFullName() : user.getUsername());

            // NEW: Overwrite the planned parts with the ACTUAL parts used!
            if (payload.containsKey("parts_used") && payload.get("parts_used") != null) {
                try {
                    ObjectMapper mapper = new ObjectMapper();
                    Object partsUsedRaw = payload.get("parts_used");
                    if (partsUsedRaw instanceof String) {
                        schedule.setPartsRequired(mapper.readTree((String) partsUsedRaw));
                    } else {
                        schedule.setPartsRequired(mapper.valueToTree(partsUsedRaw));
                    }
                } catch (Exception ex) {
                    System.out.println("Could not parse actual parts used");
                }
            }

            MaintenanceSchedule saved = maintenanceRepository.save(schedule);
            System.out.println("SUCCESS: Maintenance marked as done. Next due: " + saved.getNextDueDate());

            return ResponseEntity.ok(saved);

        } catch (Exception e) {
            System.out.println("!!! ERROR IN MAINTENANCE UPDATE !!!");
            e.printStackTrace(); // This prints the EXACT line number and cause to your console
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/maintenance/{itemId}")
    public ResponseEntity<?> deleteMaintenance(@PathVariable Long itemId) {
        try {
            maintenanceRepository.deleteById(itemId);
            return ResponseEntity.ok(Map.of("message", "Deleted Successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }
}