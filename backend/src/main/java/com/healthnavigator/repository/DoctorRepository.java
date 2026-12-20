package com.healthnavigator.repository;

import com.healthnavigator.model.Doctor;
import com.healthnavigator.model.enums.HospitalType;
import com.healthnavigator.model.enums.VerificationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {
    List<Doctor> findAllByOrderByFullNameAsc();
    List<Doctor> findByHospitalIdAndActiveTrueOrderByFullNameAsc(Long hospitalId);
    long countByActiveTrue();
    long countByVerificationStatus(VerificationStatus status);

    @Query("""
        SELECT d FROM Doctor d
        LEFT JOIN d.hospital h
        WHERE d.active = true
          AND (:q IS NULL OR LOWER(d.fullName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(d.specialty) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(COALESCE(d.qualifications, '')) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(COALESCE(h.name, '')) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:specialty IS NULL OR LOWER(d.specialty) = LOWER(:specialty))
          AND (:city IS NULL OR LOWER(COALESCE(h.city, '')) = LOWER(:city))
          AND (:hospitalType IS NULL OR h.hospitalType = :hospitalType)
          AND (:language IS NULL OR LOWER(COALESCE(d.languagesSpoken, '')) LIKE LOWER(CONCAT('%', :language, '%')))
        ORDER BY d.fullName ASC
        """)
    List<Doctor> searchDoctors(
            @Param("q") String q,
            @Param("specialty") String specialty,
            @Param("city") String city,
            @Param("hospitalType") HospitalType hospitalType,
            @Param("language") String language
    );

    @Query("SELECT DISTINCT d.specialty FROM Doctor d WHERE d.active = true ORDER BY d.specialty ASC")
    List<String> findDistinctSpecialties();
}
