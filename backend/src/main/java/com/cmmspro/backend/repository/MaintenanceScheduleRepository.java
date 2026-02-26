package com.cmmspro.backend.repository;

import com.cmmspro.backend.dto.MaintenanceDashboardDTO;
import com.cmmspro.backend.model.MaintenanceSchedule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface MaintenanceScheduleRepository extends JpaRepository<MaintenanceSchedule, Long> {

    List<MaintenanceSchedule> findByAssetIdOrderByNextDueDateAsc(Long assetId);

    // --- THE DASHBOARD SQL JOIN ---
    @Query(value = "SELECT m.id, m.asset_id, m.task_name, m.frequency_days, " +
            "m.last_maintenance_date, m.next_due_date, " +
            "CAST(m.parts_required AS text) as parts_required, " +
            "CAST(m.checklist AS text) as checklist, " +
            "a.name as asset_name, a.tag_number " +
            "FROM maintenance_schedules m " +
            "LEFT JOIN assets a ON m.asset_id = a.id", nativeQuery = true)
    List<MaintenanceDashboardDTO> findAllMaintenanceWithAssetDetails();
}