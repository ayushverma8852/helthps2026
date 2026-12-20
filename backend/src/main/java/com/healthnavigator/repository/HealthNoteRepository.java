package com.healthnavigator.repository;

import com.healthnavigator.model.HealthNote;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface HealthNoteRepository extends JpaRepository<HealthNote, Long> {
    List<HealthNote> findByUserIdOrderByNoteDateDescCreatedAtDesc(Long userId);
    Optional<HealthNote> findByIdAndUserId(Long id, Long userId);
    long countByUserId(Long userId);
}
