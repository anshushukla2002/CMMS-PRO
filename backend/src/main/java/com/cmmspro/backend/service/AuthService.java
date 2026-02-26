package com.cmmspro.backend.service;

import com.cmmspro.backend.config.JwtUtil;
import com.cmmspro.backend.model.User;
import com.cmmspro.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
public class AuthService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtil jwtUtil;

    public Map<String, Object> login(String username, String password) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new RuntimeException("Invalid password");
        }

        if (user.getIsActive() != null && !user.getIsActive()) {
            throw new RuntimeException("Account Deactivated");
        }

        String token = jwtUtil.generateToken(username);

        // --- CALCULATE PERMISSION MATRIX (Just like Node.js) ---
        boolean isSuper = "SuperAdmin".equals(user.getRole());
        Map<String, Boolean> permissions = new HashMap<>();
        permissions.put("perm_add_assets", isSuper || Boolean.TRUE.equals(user.getPermAddAssets()));
        permissions.put("perm_import_assets", isSuper || Boolean.TRUE.equals(user.getPermImportAssets()));
        permissions.put("perm_upload_docs", isSuper || Boolean.TRUE.equals(user.getPermUploadDocs()));
        permissions.put("perm_manage_users", isSuper || Boolean.TRUE.equals(user.getPermManageUsers()));
        permissions.put("perm_request_permit", isSuper || Boolean.TRUE.equals(user.getPermRequestPermit()));
        permissions.put("perm_approve_safety", isSuper || Boolean.TRUE.equals(user.getPermApproveSafety()));
        permissions.put("perm_start_work", isSuper || Boolean.TRUE.equals(user.getPermStartWork()));
        permissions.put("perm_perform_maintenance", isSuper || Boolean.TRUE.equals(user.getPermPerformMaintenance()));
        permissions.put("perm_perform_maintenance_other", isSuper || Boolean.TRUE.equals(user.getPermPerformMaintenanceOther()));

        // --- THE MISSING PERMISSIONS ADDED TO LOGIN PAYLOAD ---
        permissions.put("perm_edit_assets", isSuper || Boolean.TRUE.equals(user.getPermEditAssets()));
        permissions.put("perm_delete_assets", isSuper || Boolean.TRUE.equals(user.getPermDeleteAssets()));
        permissions.put("perm_all_notifications", isSuper || Boolean.TRUE.equals(user.getPermAllNotifications()));

        // --- BUNDLE EXACTLY AS REACT EXPECTS ---
        Map<String, Object> userMap = new HashMap<>();
        userMap.put("id", user.getId());
        userMap.put("username", user.getUsername());
        userMap.put("full_name", user.getFullName());
        userMap.put("role", user.getRole());
        userMap.put("department", user.getDepartment());
        userMap.put("permissions", permissions);

        Map<String, Object> response = new HashMap<>();
        response.put("token", token);
        response.put("user", userMap);

        return response;
    }
}