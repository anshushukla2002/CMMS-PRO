package com.cmmspro.backend.service;

import com.cmmspro.backend.model.User;
import com.cmmspro.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public User createUser(User user) {
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        return userRepository.save(user);
    }

    public User updateUser(Long id, User updatedUser) {
        User existingUser = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));

        existingUser.setFullName(updatedUser.getFullName());
        existingUser.setUsername(updatedUser.getUsername());
        existingUser.setRole(updatedUser.getRole());
        existingUser.setDepartment(updatedUser.getDepartment());

        if (updatedUser.getPassword() != null && !updatedUser.getPassword().isEmpty()) {
            existingUser.setPassword(passwordEncoder.encode(updatedUser.getPassword()));
        }

        return userRepository.save(existingUser);
    }

    public void toggleUserStatus(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        user.setIsActive(!user.getIsActive());
        userRepository.save(user);
    }

    public void deleteUser(Long id) {
        userRepository.deleteById(id);
    }

    @Transactional
    public void updateBatchPermissions(List<User> usersFromReact) {
        for (User incoming : usersFromReact) {
            if ("SuperAdmin".equals(incoming.getRole())) continue;

            User existing = userRepository.findById(incoming.getId()).orElse(null);
            if (existing != null) {
                existing.setPermAddAssets(incoming.getPermAddAssets());
                existing.setPermImportAssets(incoming.getPermImportAssets());
                existing.setPermUploadDocs(incoming.getPermUploadDocs());
                existing.setPermManageUsers(incoming.getPermManageUsers());
                existing.setPermRequestPermit(incoming.getPermRequestPermit());
                existing.setPermApproveSafety(incoming.getPermApproveSafety());
                existing.setPermStartWork(incoming.getPermStartWork());
                existing.setPermPerformMaintenance(incoming.getPermPerformMaintenance());
                existing.setPermPerformMaintenanceOther(incoming.getPermPerformMaintenanceOther());

                // --- THE FIX: NOW JAVA SAVES THE EDIT AND DELETE CHECKBOXES ---
                existing.setPermEditAssets(incoming.getPermEditAssets());
                existing.setPermDeleteAssets(incoming.getPermDeleteAssets());
                existing.setPermAllNotifications(incoming.getPermAllNotifications()); // for all notification permission
                // --------------------------------------------------------------

                userRepository.save(existing);
            }
        }
    }

    // For Settings.jsx
    public void changePassword(String username, String oldPassword, String newPassword) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!passwordEncoder.matches(oldPassword, user.getPassword())) {
            throw new RuntimeException("Incorrect current password");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }
}