package com.cmmspro.backend.service;

import com.cmmspro.backend.dto.WorkPermitDashboardDTO;
import com.cmmspro.backend.model.User;
import com.cmmspro.backend.model.WorkPermit;
import com.cmmspro.backend.repository.UserRepository;
import com.cmmspro.backend.repository.WorkPermitRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@Service
public class WorkPermitService {

    @Autowired
    private WorkPermitRepository permitRepository;

    @Autowired
    private UserRepository userRepository;

    private User getLoggedInUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    // 1. CREATE PERMIT
    public WorkPermit createPermit(WorkPermit permit) {
        User user = getLoggedInUser();

        permit.setIssuedBy(user.getUsername());
        permit.setIssuerDepartment(user.getDepartment());
        permit.setStatus("OPEN");
        permit.setCurrentStep("OPEN");
        permit.setCreatedAt(LocalDateTime.now());

        return permitRepository.save(permit);
    }

    // 2. GET ALL
    public List<WorkPermitDashboardDTO> getAllPermits() {
        return permitRepository.findAllActivePermitsWithAsset();
    }

    // 3. GET BY ID
    public WorkPermitDashboardDTO getPermitById(Long id) {
        return permitRepository.findPermitByIdWithAsset(id)
                .orElseThrow(() -> new RuntimeException("Permit not found"));
    }

    // 4. GET BY ASSET
    public List<WorkPermitDashboardDTO> getAssetPermits(Long assetId) {
        return permitRepository.findActivePermitsByAssetId(assetId);
    }

    // 5. UPDATE STATUS (With Time Freezes & Audit Logs)
    @Transactional
    public void updateStatus(Long id, Map<String, String> payload) {
        User user = getLoggedInUser();
        WorkPermit permit = permitRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Permit not found"));

        String status = payload.get("status");
        String remark = payload.get("remark");
        if (remark == null) remark = "";

        // FORMAT FIX: Mimic Node.js new Date().toLocaleString() perfectly for React parser
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("M/d/yyyy, h:mm:ss a");
        String timeString = LocalDateTime.now().format(formatter);

        // Build the exact string React is looking for: "\n[Date] username: APPROVED - remark"
        String logEntry = "\n[" + timeString + "] " + user.getUsername() + ": " + status + " - " + remark;

        permit.setStatus(status);

        String existingRemarks = permit.getRemarks() == null ? "" : permit.getRemarks();
        permit.setRemarks(existingRemarks + logEntry);

        // --- THE TIME FREEZE LOGIC ---
        if ("APPROVED".equalsIgnoreCase(status)) {
            permit.setSafetyApprovedAt(LocalDateTime.now());
        } else if ("IN PROGRESS".equalsIgnoreCase(status)) {
            LocalDateTime now = LocalDateTime.now();
            // FOR THE FRONTEND: Overwrite valid_from just like the old Node.js server did!
            permit.setValidFrom(now);
            // FOR THE DATABASE: We still save the audit trail quietly in the background
            permit.setWorkStartedAt(now);
        } else if ("COMPLETED".equalsIgnoreCase(status)) {
            permit.setWorkCompletedAt(LocalDateTime.now());
        }

        permitRepository.save(permit);
    }

    // 6. DELETE PERMIT (Soft Delete with SuperAdmin Protection)
    public void deletePermit(Long id) {
        User user = getLoggedInUser();

        if (!"SuperAdmin".equalsIgnoreCase(user.getRole())) {
            throw new RuntimeException("Access Denied: SuperAdmin Only");
        }

        WorkPermit permit = permitRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Permit not found"));

        permit.setStatus("DELETED");
        permitRepository.save(permit);
    }

    // 7. CLOSE PERMIT
    public void closePermit(Long id) {
        WorkPermit permit = permitRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Permit not found"));
        permit.setStatus("CLOSED");
        permitRepository.save(permit);
    }
}