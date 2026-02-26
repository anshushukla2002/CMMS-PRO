package com.cmmspro.backend.service;

import com.cmmspro.backend.dto.BatchResponse;
import com.cmmspro.backend.model.Asset;
import com.cmmspro.backend.model.User;
import com.cmmspro.backend.repository.AssetRepository;
import com.cmmspro.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class AssetService {

    @Autowired
    private AssetRepository assetRepository;

    @Autowired
    private UserRepository userRepository;

    private User getLoggedInUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    // 1. GET ALL
    public List<Asset> getAllAssets() {
        return assetRepository.findAll();
    }

    // 2. CREATE
    public Asset createAsset(Asset asset) {
        User user = getLoggedInUser();

        boolean isSuper = "SuperAdmin".equalsIgnoreCase(user.getRole()) || "Admin".equalsIgnoreCase(user.getRole());
        boolean sameDept = user.getDepartment() != null && user.getDepartment().equalsIgnoreCase(asset.getDepartment());
        boolean hasPerm = user.getPermAddAssets() != null && user.getPermAddAssets();

        if (!isSuper && !sameDept && !hasPerm) {
            throw new RuntimeException("Access Denied for Dept: " + asset.getDepartment());
        }

        asset.setCreatedBy(user.getUsername());
        asset.setCreatedAt(LocalDateTime.now()); // Fix for the "null" creation date
        return assetRepository.save(asset);
    }

    // 3. DELETE
    public void deleteAsset(Long id) {
        User user = getLoggedInUser();
        Asset asset = assetRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Asset not found"));

        // Global admins or users in the same department
        boolean isSuper = List.of("SuperAdmin", "Admin", "Unit Head").contains(user.getRole());
        boolean sameDept = user.getDepartment() != null && user.getDepartment().equalsIgnoreCase(asset.getDepartment());

        if (!isSuper && !sameDept) {
            throw new RuntimeException("Access Denied to delete asset in Dept: " + asset.getDepartment());
        }

        assetRepository.delete(asset);
    }

    // 4. BATCH IMPORT
    public BatchResponse importBatch(List<Asset> assets) {
        User user = getLoggedInUser();
        boolean isSuper = List.of("SuperAdmin", "Admin").contains(user.getRole());
        boolean canImportGlobal = user.getPermImportAssets() != null && user.getPermImportAssets();

        int successCount = 0;
        int failCount = 0;
        List<String> errors = new ArrayList<>();

        for (int i = 0; i < assets.size(); i++) {
            Asset item = assets.get(i);
            int rowNum = i + 1;
            String dept = item.getDepartment() != null ? item.getDepartment() : user.getDepartment();

            if (item.getName() == null || item.getTagNumber() == null || dept == null) {
                failCount++;
                errors.add("Row " + rowNum + ": Missing Data");
                continue;
            }

            if (!isSuper && !canImportGlobal && (user.getDepartment() == null || !user.getDepartment().equalsIgnoreCase(dept))) {
                failCount++;
                errors.add("Row " + rowNum + ": Access Denied for " + dept);
                continue;
            }

            try {
                item.setDepartment(dept);
                item.setCategory(item.getCategory() == null ? "General" : item.getCategory());
                item.setCreatedBy(user.getUsername());
                item.setCreatedAt(LocalDateTime.now());
                assetRepository.save(item);
                successCount++;
            } catch (Exception e) {
                failCount++;
                errors.add("Row " + rowNum + ": " + e.getMessage());
            }
        }

        BatchResponse response = new BatchResponse();
        response.setSuccess(successCount);
        response.setFailed(failCount);
        response.setErrors(errors.size() > 20 ? errors.subList(0, 20) : errors); // Max 20 errors like Node
        return response;
    }
}