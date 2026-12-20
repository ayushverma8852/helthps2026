package com.healthnavigator.repository;

import com.healthnavigator.model.Hospital;
import com.healthnavigator.model.enums.HospitalType;
import com.healthnavigator.model.enums.VerificationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface HospitalRepository extends JpaRepository<Hospital, Long> {
    List<Hospital> findByActiveTrueOrderByNameAsc();
    List<Hospital> findAllByOrderByNameAsc();
    long countByActiveTrue();
    long countByVerificationStatus(VerificationStatus status);
    long countByHospitalType(HospitalType type);

    @Query("""
        SELECT DISTINCT h FROM Hospital h
        LEFT JOIN h.specialties s
        WHERE h.active = true
          AND (:q IS NULL OR LOWER(h.name) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(COALESCE(h.area, '')) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(COALESCE(h.address, '')) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(COALESCE(s, '')) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:city IS NULL OR LOWER(h.city) = LOWER(:city))
          AND (:area IS NULL OR LOWER(COALESCE(h.area, '')) = LOWER(:area))
          AND (:type IS NULL OR h.hospitalType = :type)
          AND (:specialty IS NULL OR LOWER(s) = LOWER(:specialty))
          AND (:emergencyOnly = false OR h.emergencyAvailable = true)
        ORDER BY h.name ASC
        """)
    List<Hospital> searchHospitals(
            @Param("q") String q,
            @Param("city") String city,
            @Param("area") String area,
            @Param("type") HospitalType type,
            @Param("specialty") String specialty,
            @Param("emergencyOnly") boolean emergencyOnly
    );

    @Query("SELECT DISTINCT h.city FROM Hospital h WHERE h.active = true ORDER BY h.city ASC")
    List<String> findDistinctCities();

    @Query("SELECT DISTINCT h.area FROM Hospital h WHERE h.active = true AND h.area IS NOT NULL ORDER BY h.area ASC")
    List<String> findDistinctAreas();

    @Query("SELECT DISTINCT s FROM Hospital h JOIN h.specialties s WHERE h.active = true ORDER BY s ASC")
    List<String> findDistinctSpecialties();
}
