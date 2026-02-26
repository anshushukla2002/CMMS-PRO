package com.cmmspro.backend.controller;

import com.cmmspro.backend.model.Asset;
import com.cmmspro.backend.model.User;
import com.cmmspro.backend.repository.AssetRepository;
import com.cmmspro.backend.repository.UserRepository;
import com.cmmspro.backend.service.AssetService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/assets")
@CrossOrigin(origins = "*")
public class AssetController {

    @Autowired
    private AssetService assetService;

    @Autowired
    private AssetRepository assetRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private com.cmmspro.backend.repository.MaintenanceScheduleRepository maintenanceRepository;

    // 1. GET ALL ASSETS
    @GetMapping
    public ResponseEntity<List<Asset>> getAllAssets() {
        return ResponseEntity.ok(assetService.getAllAssets());
    }

    // 2. CREATE ASSET
    @PostMapping
    public ResponseEntity<?> createAsset(@RequestBody Asset asset) {
        try {
            String username = SecurityContextHolder.getContext().getAuthentication().getName();
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            asset.setCreatedBy(username);

            // --- THE CRITICAL INTERCEPTOR (Fixes the Blank Department bug) ---
            if (asset.getDepartment() == null || asset.getDepartment().trim().isEmpty()) {
                asset.setDepartment(user.getDepartment());
            }

            if (asset.getSpecs() == null) {
                asset.setSpecs(new HashMap<>());
            }

            Asset newAsset = assetService.createAsset(asset);
            return ResponseEntity.ok(newAsset);

        } catch (RuntimeException e) {
            return ResponseEntity.status(403).body(Map.of("error", e.getMessage()));
        }
    }

    // 3. UPDATE ASSET (EDIT) - 100% Node.js Parity
    @PutMapping("/{id}")
    public ResponseEntity<?> updateAsset(@PathVariable Long id, @RequestBody Asset updatedData) {
        try {
            String username = SecurityContextHolder.getContext().getAuthentication().getName();
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Asset existingAsset = assetRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Asset not found"));

            // Permission Matrix Check
            boolean isSuper = List.of("SuperAdmin", "Admin").contains(user.getRole());
            boolean hasPerm = Boolean.TRUE.equals(user.getPermEditAssets());
            boolean sameDept = user.getDepartment() != null && user.getDepartment().equals(existingAsset.getDepartment());

            if (!isSuper && (!hasPerm || !sameDept)) {
                return ResponseEntity.status(403).body(Map.of("error", "Access Denied: You can only edit assets in your department."));
            }

            // Only SuperAdmins can change an asset's department to something else
            String finalDept = existingAsset.getDepartment();
            if (isSuper && updatedData.getDepartment() != null && !updatedData.getDepartment().trim().isEmpty()) {
                finalDept = updatedData.getDepartment();
            }

            existingAsset.setName(updatedData.getName());
            existingAsset.setTagNumber(updatedData.getTagNumber());
            existingAsset.setSerialNumber(updatedData.getSerialNumber());
            existingAsset.setModel(updatedData.getModel());
            existingAsset.setCategory(updatedData.getCategory());
            existingAsset.setDepartment(finalDept);
            existingAsset.setLocation(updatedData.getLocation());
            existingAsset.setSection(updatedData.getSection());
            existingAsset.setSubSection(updatedData.getSubSection());
            existingAsset.setSpecs(updatedData.getSpecs() != null ? updatedData.getSpecs() : new HashMap<>());

            assetRepository.save(existingAsset);
            return ResponseEntity.ok(existingAsset);

        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // 4. DELETE ASSET - 100% Node.js Parity
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteAsset(@PathVariable Long id) {
        try {
            String username = SecurityContextHolder.getContext().getAuthentication().getName();
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Asset existingAsset = assetRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Asset not found"));

            // Permission Matrix Check
            boolean isSuper = List.of("SuperAdmin", "Admin").contains(user.getRole());
            boolean hasPerm = Boolean.TRUE.equals(user.getPermDeleteAssets());
            boolean sameDept = user.getDepartment() != null && user.getDepartment().equals(existingAsset.getDepartment());

            if (!isSuper && (!hasPerm || !sameDept)) {
                return ResponseEntity.status(403).body(Map.of("error", "Access Denied: You can only delete assets in your department."));
            }

            assetRepository.delete(existingAsset);
            return ResponseEntity.ok(Map.of("message", "Deleted Successfully"));

        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // 5. BATCH IMPORT ASSETS
    @PostMapping("/batch")
    public ResponseEntity<?> importBatch(@RequestBody Map<String, List<Asset>> payload) {
        try {
            String username = SecurityContextHolder.getContext().getAuthentication().getName();
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            List<Asset> assets = payload.get("assets");
            int successCount = 0;
            int failCount = 0;
            List<String> errors = new ArrayList<>();

            for (Asset item : assets) {
                String dept = (item.getDepartment() != null && !item.getDepartment().trim().isEmpty())
                        ? item.getDepartment() : user.getDepartment();
                item.setDepartment(dept);
                item.setCreatedBy(username);
                if (item.getSpecs() == null) item.setSpecs(new HashMap<>());

                try {
                    assetService.createAsset(item);
                    successCount++;
                } catch (Exception e) {
                    failCount++;
                }
            }
            return ResponseEntity.ok(Map.of("success", successCount, "failed", failCount, "errors", errors));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    /// 6. GET ALL MAINTENANCE (For Dashboard Alarms)
    @GetMapping("/maintenance/all")
    public ResponseEntity<?> getAllMaintenance() {
        try {
            // This triggers the SQL JOIN to send tag_number directly to the React Dashboard!
            return ResponseEntity.ok(maintenanceRepository.findAllMaintenanceWithAssetDetails());
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }
}