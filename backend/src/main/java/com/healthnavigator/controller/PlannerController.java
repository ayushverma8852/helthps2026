package com.healthnavigator.controller;

import com.healthnavigator.dto.PlannerDtos.*;
import com.healthnavigator.model.User;
import com.healthnavigator.model.enums.AppointmentStatus;
import com.healthnavigator.security.SecurityUtils;
import com.healthnavigator.service.PlannerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/planner")
public class PlannerController {

    private final PlannerService plannerService;
    private final SecurityUtils securityUtils;

    public PlannerController(PlannerService plannerService, SecurityUtils securityUtils) {
        this.plannerService = plannerService;
        this.securityUtils = securityUtils;
    }

    @GetMapping("/dashboard")
    public DashboardSummaryResponse getDashboard() {
        return plannerService.getDashboardSummary(securityUtils.getCurrentUser());
    }

    @GetMapping("/profile")
    public HealthProfileDto getProfile() {
        return plannerService.getProfile(securityUtils.getCurrentUser());
    }

    @PutMapping("/profile")
    public HealthProfileDto updateProfile(@RequestBody HealthProfileDto req) {
        return plannerService.updateProfile(securityUtils.getCurrentUser(), req);
    }

    @GetMapping("/appointments")
    public List<AppointmentResponse> getAppointments(@RequestParam(required = false) AppointmentStatus status) {
        return plannerService.getAppointments(securityUtils.getCurrentUser(), status);
    }

    @PostMapping("/appointments")
    public ResponseEntity<AppointmentResponse> createAppointment(@Valid @RequestBody AppointmentRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(plannerService.createAppointment(securityUtils.getCurrentUser(), req));
    }

    @PutMapping("/appointments/{id}")
    public AppointmentResponse updateAppointment(@PathVariable Long id, @Valid @RequestBody AppointmentRequest req) {
        return plannerService.updateAppointment(securityUtils.getCurrentUser(), id, req);
    }

    @DeleteMapping("/appointments/{id}")
    public Map<String, String> deleteAppointment(@PathVariable Long id) {
        plannerService.deleteAppointment(securityUtils.getCurrentUser(), id);
        return Map.of("message", "Appointment removed.");
    }

    @GetMapping("/reminders")
    public List<ReminderResponse> getReminders() {
        return plannerService.getReminders(securityUtils.getCurrentUser());
    }

    @PostMapping("/reminders")
    public ResponseEntity<ReminderResponse> createReminder(@Valid @RequestBody ReminderRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(plannerService.createReminder(securityUtils.getCurrentUser(), req));
    }

    @PutMapping("/reminders/{id}")
    public ReminderResponse updateReminder(@PathVariable Long id, @Valid @RequestBody ReminderRequest req) {
        return plannerService.updateReminder(securityUtils.getCurrentUser(), id, req);
    }

    @PatchMapping("/reminders/{id}/toggle")
    public ReminderResponse toggleReminder(@PathVariable Long id, @RequestBody Map<String, Boolean> body) {
        User user = securityUtils.getCurrentUser();
        boolean completed = Boolean.TRUE.equals(body.get("completed"));
        return plannerService.toggleReminder(user, id, completed);
    }

    @DeleteMapping("/reminders/{id}")
    public Map<String, String> deleteReminder(@PathVariable Long id) {
        plannerService.deleteReminder(securityUtils.getCurrentUser(), id);
        return Map.of("message", "Reminder removed.");
    }

    @GetMapping("/notes")
    public List<HealthNoteResponse> getNotes() {
        return plannerService.getNotes(securityUtils.getCurrentUser());
    }

    @PostMapping("/notes")
    public ResponseEntity<HealthNoteResponse> createNote(@Valid @RequestBody HealthNoteRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(plannerService.createNote(securityUtils.getCurrentUser(), req));
    }

    @PutMapping("/notes/{id}")
    public HealthNoteResponse updateNote(@PathVariable Long id, @Valid @RequestBody HealthNoteRequest req) {
        return plannerService.updateNote(securityUtils.getCurrentUser(), id, req);
    }

    @DeleteMapping("/notes/{id}")
    public Map<String, String> deleteNote(@PathVariable Long id) {
        plannerService.deleteNote(securityUtils.getCurrentUser(), id);
        return Map.of("message", "Health note removed.");
    }
}
