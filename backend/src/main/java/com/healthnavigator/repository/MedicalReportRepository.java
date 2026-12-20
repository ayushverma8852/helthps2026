package com.healthnavigator.repository;

import com.healthnavigator.model.MedicalReport;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface MedicalReportRepository extends JpaRepository<MedicalReport, Long> {
    List<MedicalReport> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<MedicalReport> findByIdAndUserId(Long id, Long userId);
    long countByUserId(Long userId);
    List<MedicalReport> findByRetentionExpiresAtBefore(LocalDateTime cutoff);
}
