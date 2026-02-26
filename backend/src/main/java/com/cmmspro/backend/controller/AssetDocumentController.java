package com.cmmspro.backend.controller;

import com.cmmspro.backend.model.AssetDocument;
import com.cmmspro.backend.model.User;
import com.cmmspro.backend.repository.AssetDocumentRepository;
import com.cmmspro.backend.repository.UserRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/assets")
public class AssetDocumentController {

    @Autowired
    private AssetDocumentRepository documentRepository;

    @Autowired
    private UserRepository userRepository;

    private final String UPLOAD_DIR = "uploads/";

    private User getLoggedInUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username).orElseThrow(() -> new RuntimeException("User not found"));
    }

    // 1. UPLOAD DOCUMENT (NOW SECURED WITH FIREWALL)
    @PostMapping("/{id}/documents")
    public ResponseEntity<?> uploadDocument(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @RequestParam("visibility") String visibility,
            @RequestParam(value = "allowed_users", required = false) String allowedUsersStr) {
        try {
            User user = getLoggedInUser();

            File directory = new File(UPLOAD_DIR);
            if (!directory.exists()) directory.mkdirs();

            // --- SECURITY FIREWALL START ---

            // 1. Strip out path traversal characters (like ../)
            String rawFileName = file.getOriginalFilename();
            if (rawFileName == null) rawFileName = "unknown_file";
            String cleanFileName = StringUtils.cleanPath(rawFileName);

            if (cleanFileName.contains("..")) {
                return ResponseEntity.status(400).body(Map.of("error", "Security Violation: Path Traversal Detected."));
            }

            // 2. Enforce strict file extension whitelisting
            String fileType = "";
            int dotIndex = cleanFileName.lastIndexOf('.');
            if (dotIndex > 0) {
                fileType = cleanFileName.substring(dotIndex + 1).toLowerCase();
            }

            List<String> allowedExtensions = Arrays.asList("pdf", "jpg", "jpeg", "png", "docx", "xlsx", "xls", "csv", "txt");
            if (!allowedExtensions.contains(fileType)) {
                return ResponseEntity.status(400).body(Map.of("error", "Security Violation: Executable or unsupported files are strictly prohibited."));
            }

            // 3. Prevent file overwriting and sanitize the final name (remove spaces/special characters)
            String sanitizedName = cleanFileName.replaceAll("[^a-zA-Z0-9\\.\\-]", "_");
            String finalFileName = System.currentTimeMillis() + "-" + sanitizedName;

            // --- SECURITY FIREWALL END ---

            Path filePath = Paths.get(UPLOAD_DIR + finalFileName);
            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            // FIX: Parse the JSON string from React into a Java List
            List<Long> allowedUsersList = null;
            if (allowedUsersStr != null && !allowedUsersStr.isEmpty() && !allowedUsersStr.equals("null")) {
                ObjectMapper mapper = new ObjectMapper();
                allowedUsersList = mapper.readValue(allowedUsersStr, new TypeReference<List<Long>>(){});
            }

            AssetDocument doc = new AssetDocument();
            doc.setAssetId(id);
            doc.setFileName(sanitizedName); // Save the clean name for display
            doc.setFilePath(filePath.toString());
            doc.setFileType(fileType);
            doc.setUploadedBy(user.getId());
            doc.setVisibility(visibility != null ? visibility : "ALL");
            doc.setAllowedUsers(allowedUsersList);

            documentRepository.save(doc);

            return ResponseEntity.ok(Map.of("message", "Uploaded Successfully"));

        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // 2. GET DOCUMENTS
    @GetMapping("/{id}/documents")
    public ResponseEntity<?> getAssetDocuments(@PathVariable Long id) {
        try {
            User requester = getLoggedInUser();
            List<AssetDocument> allDocs = documentRepository.findByAssetIdOrderByCreatedAtDesc(id);

            List<AssetDocument> safeDocs = allDocs.stream().filter(doc -> {
                if ("SuperAdmin".equals(requester.getRole())) return true;
                if (requester.getId().equals(doc.getUploadedBy())) return true;

                if ("ADMIN".equals(doc.getVisibility())) {
                    return List.of("Admin", "Manager", "Unit Head").contains(requester.getRole());
                }

                if ("DEPT".equals(doc.getVisibility())) {
                    User uploader = userRepository.findById(doc.getUploadedBy()).orElse(null);
                    return uploader != null && requester.getDepartment().equals(uploader.getDepartment());
                }

                if ("CUSTOM".equals(doc.getVisibility()) && doc.getAllowedUsers() != null) {
                    return doc.getAllowedUsers().contains(requester.getId());
                }

                return true;
            }).collect(Collectors.toList());

            return ResponseEntity.ok(safeDocs);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // 3. DOWNLOAD DOCUMENT
    @GetMapping("/documents/{docId}/download")
    public ResponseEntity<?> downloadDocument(@PathVariable Long docId) {
        try {
            AssetDocument doc = documentRepository.findById(docId)
                    .orElseThrow(() -> new RuntimeException("Document not found"));

            Path filePath = Paths.get(doc.getFilePath());
            Resource resource = new UrlResource(filePath.toUri());

            if (resource.exists() || resource.isReadable()) {
                return ResponseEntity.ok()
                        .contentType(MediaType.APPLICATION_OCTET_STREAM)
                        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + doc.getFileName() + "\"")
                        .body(resource);
            } else {
                return ResponseEntity.status(404).body(Map.of("error", "File missing from server disk"));
            }
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // 4. DELETE DOCUMENT
    @DeleteMapping("/documents/{docId}")
    public ResponseEntity<?> deleteDocument(@PathVariable Long docId) {
        try {
            User user = getLoggedInUser();
            AssetDocument doc = documentRepository.findById(docId).orElseThrow(() -> new RuntimeException("Not found"));

            boolean isOwner = user.getId().equals(doc.getUploadedBy());
            boolean isAdmin = List.of("SuperAdmin", "Admin").contains(user.getRole());

            if (!isOwner && !isAdmin) return ResponseEntity.status(403).body(Map.of("error", "Access Denied"));

            File file = new File(doc.getFilePath());
            if (file.exists()) file.delete();

            documentRepository.delete(doc);
            return ResponseEntity.ok(Map.of("message", "Deleted"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }
}