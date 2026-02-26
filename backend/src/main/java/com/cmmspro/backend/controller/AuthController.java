package com.cmmspro.backend.controller;

import com.cmmspro.backend.dto.LoginRequest;
import com.cmmspro.backend.model.User;
import com.cmmspro.backend.repository.UserRepository;
import com.cmmspro.backend.service.AuthService;
import com.cmmspro.backend.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserService userService;

    // 1. LOGIN (Now with HTTP-Only Cookies!)
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest loginRequest) {
        try {
            // AuthService still returns the user Map and the token string
            Map<String, Object> response = authService.login(
                    loginRequest.getUsername(),
                    loginRequest.getPassword()
            );

            String token = (String) response.get("token");

            // --- THE MAGIC COOKIE ---
            ResponseCookie cookie = ResponseCookie.from("jwt", token)
                    .httpOnly(true)
                    .secure(false) // Set to true when you move to HTTPS in production!
                    .path("/")
                    .maxAge(12 * 60 * 60) // 12 hours
                    .sameSite("Strict")
                    .build();

            // We remove the raw token from the JSON body so React can't see it
            response.remove("token");

            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, cookie.toString())
                    .body(response);

        } catch (RuntimeException e) {
            return ResponseEntity.status(400).body(Map.of("error", e.getMessage()));
        }
    }

    // 2. LOGOUT (Destroys the Cookie)
    @PostMapping("/logout")
    public ResponseEntity<?> logout() {
        ResponseCookie cookie = ResponseCookie.from("jwt", "")
                .httpOnly(true)
                .secure(false)
                .path("/")
                .maxAge(0) // 0 maxAge instantly kills the cookie
                .sameSite("Strict")
                .build();

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(Map.of("message", "Logged out successfully"));
    }

    // 3. HEARTBEAT
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser() {
        // ... (Keep your exact existing getCurrentUser /me logic here)
        try {
            String username = SecurityContextHolder.getContext().getAuthentication().getName();
            if ("anonymousUser".equals(username)) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            User user = userRepository.findByUsername(username).orElseThrow(() -> new RuntimeException("User not found"));

            boolean isSuper = "SuperAdmin".equals(user.getRole());
            Map<String, Boolean> permissions = new HashMap<>();
            permissions.put("perm_add_assets", isSuper || Boolean.TRUE.equals(user.getPermAddAssets()));
            permissions.put("perm_import_assets", isSuper || Boolean.TRUE.equals(user.getPermImportAssets()));
            permissions.put("perm_upload_docs", isSuper || Boolean.TRUE.equals(user.getPermUploadDocs()));
            permissions.put("perm_manage_users", isSuper || Boolean.TRUE.equals(user.getPermManageUsers()));
            permissions.put("perm_view_all", isSuper || Boolean.TRUE.equals(user.getPermViewAll()));
            permissions.put("perm_request_permit", isSuper || Boolean.TRUE.equals(user.getPermRequestPermit()));
            permissions.put("perm_approve_safety", isSuper || Boolean.TRUE.equals(user.getPermApproveSafety()));
            permissions.put("perm_start_work", isSuper || Boolean.TRUE.equals(user.getPermStartWork()));
            permissions.put("perm_perform_maintenance", isSuper || Boolean.TRUE.equals(user.getPermPerformMaintenance()));
            permissions.put("perm_perform_maintenance_other", isSuper || Boolean.TRUE.equals(user.getPermPerformMaintenanceOther()));

            // The two new permissions!
            //permissions.put("perm_edit_assets", isSuper || Boolean.TRUE.equals(user.getPermEditAssets()));
            //permissions.put("perm_delete_assets", isSuper || Boolean.TRUE.equals(user.getPermDeleteAssets()));
            // Inside your permissions HashMap, add these two lines:
            //permissions.put("perm_edit_assets", isSuper || Boolean.TRUE.equals(user.getPermEditAssets()));
            //permissions.put("perm_delete_assets", isSuper || Boolean.TRUE.equals(user.getPermDeleteAssets()));
            permissions.put("perm_edit_assets", isSuper || Boolean.TRUE.equals(user.getPermEditAssets()));
            permissions.put("perm_delete_assets", isSuper || Boolean.TRUE.equals(user.getPermDeleteAssets()));
            permissions.put("perm_all_notifications", isSuper || Boolean.TRUE.equals(user.getPermAllNotifications())); // <--- THIS WAS MISSING!

            Map<String, Object> response = new HashMap<>();
            response.put("id", user.getId());
            response.put("username", user.getUsername());
            response.put("full_name", user.getFullName());
            response.put("role", user.getRole());
            response.put("department", user.getDepartment());
            response.put("permissions", permissions);
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
    }

    // 4. CHANGE PASSWORD
    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(@RequestBody Map<String, String> payload) {
        // ... (Keep your exact existing changePassword logic here)
        try {
            userService.changePassword(payload.get("username"), payload.get("oldPassword"), payload.get("newPassword"));
            return ResponseEntity.ok(Map.of("message", "Password Changed Successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(400).body(Map.of("error", e.getMessage()));
        }
    }
}