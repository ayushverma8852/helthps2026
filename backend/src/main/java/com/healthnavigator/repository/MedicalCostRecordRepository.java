package com.healthnavigator.repository;

import com.healthnavigator.model.MedicalCostRecord;
import com.healthnavigator.model.enums.HospitalType;
import com.healthnavigator.model.enums.VerificationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface MedicalCostRecordRepository extends JpaRepository<MedicalCostRecord, Long> {
    List<MedicalCostRecord> findAllByOrderByLastUpdatedDateDesc();
    List<MedicalCostRecord> findByTreatmentIdAndCityIgnoreCaseOrderByAvgCostAsc(Long treatmentId, String city);
    List<MedicalCostRecord> findByHospitalId(Long hospitalId);
    long countByVerificationStatus(VerificationStatus status);

    @Query("""
        SELECT c FROM MedicalCostRecord c
        WHERE c.treatment.id = :treatmentId
          AND (:city IS NULL OR LOWER(c.city) = LOWER(:city))
          AND (:category IS NULL OR c.hospitalCategory = :category)
        ORDER BY c.avgCost ASC
        """)
    List<MedicalCostRecord> findEstimates(
            @Param("treatmentId") Long treatmentId,
            @Param("city") String city,
            @Param("category") HospitalType category
    );

    @Query("SELECT DISTINCT c.city FROM MedicalCostRecord c ORDER BY c.city ASC")
    List<String> findDistinctCities();
}
