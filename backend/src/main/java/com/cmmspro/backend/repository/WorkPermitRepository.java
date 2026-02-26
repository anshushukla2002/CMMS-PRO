package com.cmmspro.backend.repository;

import com.cmmspro.backend.dto.WorkPermitDashboardDTO;
import com.cmmspro.backend.model.WorkPermit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WorkPermitRepository extends JpaRepository<WorkPermit, Long> {

    // Cast the arrays to JSON so React's frontend parses them perfectly!
    String SELECT_BASE = "SELECT wp.id, wp.asset_id, a.tag_number, a.name as asset_name, " +
            "wp.description, wp.priority, wp.receiver_name, wp.receiver_department, wp.issued_by, " +
            "wp.issuer_department, wp.status, wp.current_step, wp.remarks, " +
            "CAST(array_to_json(wp.nature_of_work) AS text) as nature_of_work, " +
            "CAST(array_to_json(wp.hazards) AS text) as hazards, " +
            "CAST(array_to_json(wp.controls) AS text) as controls, " +
            "CAST(array_to_json(wp.ppe) AS text) as ppe, " +
            "wp.created_at, wp.valid_from, wp.valid_to, wp.safety_approved_at, " +
            "wp.work_started_at, wp.work_completed_at " +
            "FROM work_permits wp LEFT JOIN assets a ON wp.asset_id = a.id ";

    @Query(value = SELECT_BASE + "WHERE wp.status != 'DELETED' ORDER BY wp.created_at DESC", nativeQuery = true)
    List<WorkPermitDashboardDTO> findAllActivePermitsWithAsset();

    @Query(value = SELECT_BASE + "WHERE wp.id = :id", nativeQuery = true)
    Optional<WorkPermitDashboardDTO> findPermitByIdWithAsset(@Param("id") Long id);

    @Query(value = SELECT_BASE + "WHERE wp.asset_id = :assetId AND wp.status != 'DELETED' ORDER BY wp.created_at DESC", nativeQuery = true)
    List<WorkPermitDashboardDTO> findActivePermitsByAssetId(@Param("assetId") Long assetId);
}