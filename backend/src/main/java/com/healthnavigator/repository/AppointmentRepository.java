package com.healthnavigator.repository;

import com.healthnavigator.model.Appointment;
import com.healthnavigator.model.enums.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findByUserIdOrderByAppointmentDateAscAppointmentTimeAsc(Long userId);
    List<Appointment> findByUserIdAndStatusOrderByAppointmentDateAscAppointmentTimeAsc(Long userId, AppointmentStatus status);
    Optional<Appointment> findByIdAndUserId(Long id, Long userId);
    long countByUserIdAndStatus(Long userId, AppointmentStatus status);
}
