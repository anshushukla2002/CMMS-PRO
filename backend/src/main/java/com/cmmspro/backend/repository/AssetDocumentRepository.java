package com.cmmspro.backend.repository;

import com.cmmspro.backend.model.AssetDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AssetDocumentRepository extends JpaRepository<AssetDocument, Long> {
    List<AssetDocument> findByAssetIdOrderByCreatedAtDesc(Long assetId);
}