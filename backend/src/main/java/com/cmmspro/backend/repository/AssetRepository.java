package com.cmmspro.backend.repository;

import com.cmmspro.backend.model.Asset;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface AssetRepository extends JpaRepository<Asset, Long> {
    // We will use this later for the department-wise permission checks
    List<Asset> findByDepartment(String department);
}