package com.healthnavigator.repository;

import com.healthnavigator.model.Treatment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface TreatmentRepository extends JpaRepository<Treatment, Long> {
    List<Treatment> findByActiveTrueOrderByNameAsc();
    List<Treatment> findAllByOrderByNameAsc();
    Optional<Treatment> findByNameIgnoreCase(String name);
    long countByActiveTrue();
}
