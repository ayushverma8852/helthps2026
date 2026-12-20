package com.healthnavigator.dto;

import com.healthnavigator.model.enums.AppointmentStatus;
import com.healthnavigator.model.enums.ReminderFrequency;
import com.healthnavigator.model.enums.ReminderType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public final class PlannerDtos {
    private PlannerDtos() {}

    public record HealthProfileDto(
            Long id,
            LocalDate dateOfBirth,
            Integer age,
            String biologicalSex,
            String bloodGroup,
            String city,
            String allergies,
            String chronicConditions,
            String emergencyContactName,
            String emergencyContactPhone,
            String notes,
            LocalDateTime updatedAt
    ) {}

    public record AppointmentRequest(
            Long hospitalId,
            Long doctorId,
            @NotBlank(message = "Title is required")
            String title,
            String providerName,
            String specialty,
            @NotNull(message = "Appointment date is required")
            LocalDate appointmentDate,
            LocalTime appointmentTime,
            AppointmentStatus status,
            String location,
            String notes
    ) {}

    public record AppointmentResponse(
            Long id,
            Long hospitalId,
            String hospitalName,
            Long doctorId,
            String doctorName,
            String title,
            String providerName,
            String specialty,
            LocalDate appointmentDate,
            LocalTime appointmentTime,
            AppointmentStatus status,
            String location,
            String notes,
            LocalDateTime updatedAt
    ) {}

    public record ReminderRequest(
            @NotNull(message = "Reminder type is required")
            ReminderType reminderType,
            @NotBlank(message = "Title is required")
            String title,
            String details,
            LocalDate dueDate,
            LocalTime reminderTime,
            ReminderFrequency frequency,
            Boolean completed
    ) {}

    public record ReminderResponse(
            Long id,
            ReminderType reminderType,
            String title,
            String details,
            LocalDate dueDate,
            LocalTime reminderTime,
            ReminderFrequency frequency,
            boolean completed,
            String sourceNote,
            LocalDateTime updatedAt
    ) {}

    public record HealthNoteRequest(
            @NotBlank(message = "Title is required")
            String title,
            String category,
            @NotBlank(message = "Note content is required")
            String content,
            LocalDate noteDate
    ) {}

    public record HealthNoteResponse(
            Long id,
            String title,
            String category,
            String content,
            LocalDate noteDate,
            LocalDateTime updatedAt
    ) {}

    public record DashboardSummaryResponse(
            long upcomingAppointments,
            long completedAppointments,
            long activeReminders,
            long healthNotes,
            long savedReports,
            long chatConversations
    ) {}
}
