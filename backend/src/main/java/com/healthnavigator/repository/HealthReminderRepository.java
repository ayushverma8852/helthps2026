package com.healthnavigator.repository;

import com.healthnavigator.model.HealthReminder;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface HealthReminderRepository extends JpaRepository<HealthReminder, Long> {
    List<HealthReminder> findByUserIdOrderByCompletedAscDueDateAscReminderTimeAsc(Long userId);
    Optional<HealthReminder> findByIdAndUserId(Long id, Long userId);
    long countByUserIdAndCompletedFalse(Long userId);
}
