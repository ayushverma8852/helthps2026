package com.healthnavigator.service;

import com.healthnavigator.dto.PlannerDtos.*;
import com.healthnavigator.exception.ResourceNotFoundException;
import com.healthnavigator.model.*;
import com.healthnavigator.model.enums.AppointmentStatus;
import com.healthnavigator.model.enums.ReminderFrequency;
import com.healthnavigator.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class PlannerService {

    private final HealthProfileRepository profileRepository;
    private final AppointmentRepository appointmentRepository;
    private final HealthReminderRepository reminderRepository;
    private final HealthNoteRepository noteRepository;
    private final HospitalRepository hospitalRepository;
    private final DoctorRepository doctorRepository;
    private final MedicalReportRepository reportRepository;
    private final ChatConversationRepository conversationRepository;

    public PlannerService(
            HealthProfileRepository profileRepository,
            AppointmentRepository appointmentRepository,
            HealthReminderRepository reminderRepository,
            HealthNoteRepository noteRepository,
            HospitalRepository hospitalRepository,
            DoctorRepository doctorRepository,
            MedicalReportRepository reportRepository,
            ChatConversationRepository conversationRepository
    ) {
        this.profileRepository = profileRepository;
        this.appointmentRepository = appointmentRepository;
        this.reminderRepository = reminderRepository;
        this.noteRepository = noteRepository;
        this.hospitalRepository = hospitalRepository;
        this.doctorRepository = doctorRepository;
        this.reportRepository = reportRepository;
        this.conversationRepository = conversationRepository;
    }

    public DashboardSummaryResponse getDashboardSummary(User user) {
        Long uid = user.getId();
        return new DashboardSummaryResponse(
                appointmentRepository.countByUserIdAndStatus(uid, AppointmentStatus.UPCOMING),
                appointmentRepository.countByUserIdAndStatus(uid, AppointmentStatus.COMPLETED),
                reminderRepository.countByUserIdAndCompletedFalse(uid),
                noteRepository.countByUserId(uid),
                reportRepository.countByUserId(uid),
                conversationRepository.countByUserId(uid)
        );
    }

    // --- Health Profile ---
    @Transactional
    public HealthProfileDto getProfile(User user) {
        HealthProfile profile = profileRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    HealthProfile p = new HealthProfile();
                    p.setUser(user);
                    p.setCity("Bhopal");
                    return profileRepository.save(p);
                });
        return toProfileDto(profile);
    }

    @Transactional
    public HealthProfileDto updateProfile(User user, HealthProfileDto req) {
        HealthProfile profile = profileRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    HealthProfile p = new HealthProfile();
                    p.setUser(user);
                    return p;
                });
        profile.setDateOfBirth(req.dateOfBirth());
        profile.setAge(req.age());
        profile.setBiologicalSex(req.biologicalSex());
        profile.setBloodGroup(req.bloodGroup());
        profile.setCity(req.city() != null && !req.city().isBlank() ? req.city().trim() : "Bhopal");
        profile.setAllergies(req.allergies());
        profile.setChronicConditions(req.chronicConditions());
        profile.setEmergencyContactName(req.emergencyContactName());
        profile.setEmergencyContactPhone(req.emergencyContactPhone());
        profile.setNotes(req.notes());
        return toProfileDto(profileRepository.save(profile));
    }

    // --- Appointments ---
    public List<AppointmentResponse> getAppointments(User user, AppointmentStatus status) {
        List<Appointment> list = (status == null)
                ? appointmentRepository.findByUserIdOrderByAppointmentDateAscAppointmentTimeAsc(user.getId())
                : appointmentRepository.findByUserIdAndStatusOrderByAppointmentDateAscAppointmentTimeAsc(user.getId(), status);
        return list.stream().map(this::toAppointmentDto).toList();
    }

    @Transactional
    public AppointmentResponse createAppointment(User user, AppointmentRequest req) {
        Appointment a = new Appointment();
        a.setUser(user);
        applyAppointment(a, req);
        return toAppointmentDto(appointmentRepository.save(a));
    }

    @Transactional
    public AppointmentResponse updateAppointment(User user, Long id, AppointmentRequest req) {
        Appointment a = appointmentRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found."));
        applyAppointment(a, req);
        return toAppointmentDto(appointmentRepository.save(a));
    }

    @Transactional
    public void deleteAppointment(User user, Long id) {
        Appointment a = appointmentRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found."));
        appointmentRepository.delete(a);
    }

    // --- Reminders ---
    public List<ReminderResponse> getReminders(User user) {
        return reminderRepository.findByUserIdOrderByCompletedAscDueDateAscReminderTimeAsc(user.getId())
                .stream().map(this::toReminderDto).toList();
    }

    @Transactional
    public ReminderResponse createReminder(User user, ReminderRequest req) {
        HealthReminder r = new HealthReminder();
        r.setUser(user);
        applyReminder(r, req);
        return toReminderDto(reminderRepository.save(r));
    }

    @Transactional
    public ReminderResponse updateReminder(User user, Long id, ReminderRequest req) {
        HealthReminder r = reminderRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Reminder not found."));
        applyReminder(r, req);
        return toReminderDto(reminderRepository.save(r));
    }

    @Transactional
    public ReminderResponse toggleReminder(User user, Long id, boolean completed) {
        HealthReminder r = reminderRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Reminder not found."));
        r.setCompleted(completed);
        return toReminderDto(reminderRepository.save(r));
    }

    @Transactional
    public void deleteReminder(User user, Long id) {
        HealthReminder r = reminderRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Reminder not found."));
        reminderRepository.delete(r);
    }

    // --- Notes ---
    public List<HealthNoteResponse> getNotes(User user) {
        return noteRepository.findByUserIdOrderByNoteDateDescCreatedAtDesc(user.getId())
                .stream().map(this::toNoteDto).toList();
    }

    @Transactional
    public HealthNoteResponse createNote(User user, HealthNoteRequest req) {
        HealthNote n = new HealthNote();
        n.setUser(user);
        applyNote(n, req);
        return toNoteDto(noteRepository.save(n));
    }

    @Transactional
    public HealthNoteResponse updateNote(User user, Long id, HealthNoteRequest req) {
        HealthNote n = noteRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Health note not found."));
        applyNote(n, req);
        return toNoteDto(noteRepository.save(n));
    }

    @Transactional
    public void deleteNote(User user, Long id) {
        HealthNote n = noteRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Health note not found."));
        noteRepository.delete(n);
    }

    private void applyAppointment(Appointment a, AppointmentRequest req) {
        a.setHospital(req.hospitalId() != null ? hospitalRepository.findById(req.hospitalId()).orElse(null) : null);
        a.setDoctor(req.doctorId() != null ? doctorRepository.findById(req.doctorId()).orElse(null) : null);
        a.setTitle(req.title().trim());
        a.setProviderName(req.providerName());
        a.setSpecialty(req.specialty());
        a.setAppointmentDate(req.appointmentDate());
        a.setAppointmentTime(req.appointmentTime());
        a.setStatus(req.status() != null ? req.status() : AppointmentStatus.UPCOMING);
        a.setLocation(req.location());
        a.setNotes(req.notes());
    }

    private void applyReminder(HealthReminder r, ReminderRequest req) {
        r.setReminderType(req.reminderType());
        r.setTitle(req.title().trim());
        r.setDetails(req.details());
        r.setDueDate(req.dueDate());
        r.setReminderTime(req.reminderTime());
        r.setFrequency(req.frequency() != null ? req.frequency() : ReminderFrequency.ONCE);
        if (req.completed() != null) {
            r.setCompleted(req.completed());
        }
        r.setSourceNote("User-entered reminder (not a medical prescription or dosage change)");
    }

    private void applyNote(HealthNote n, HealthNoteRequest req) {
        n.setTitle(req.title().trim());
        n.setCategory(req.category() != null && !req.category().isBlank() ? req.category().trim().toUpperCase() : "GENERAL");
        n.setContent(req.content().trim());
        n.setNoteDate(req.noteDate() != null ? req.noteDate() : LocalDate.now());
    }

    private HealthProfileDto toProfileDto(HealthProfile p) {
        return new HealthProfileDto(
                p.getId(), p.getDateOfBirth(), p.getAge(), p.getBiologicalSex(),
                p.getBloodGroup(), p.getCity(), p.getAllergies(), p.getChronicConditions(),
                p.getEmergencyContactName(), p.getEmergencyContactPhone(), p.getNotes(), p.getUpdatedAt()
        );
    }

    private AppointmentResponse toAppointmentDto(Appointment a) {
        return new AppointmentResponse(
                a.getId(),
                a.getHospital() != null ? a.getHospital().getId() : null,
                a.getHospital() != null ? a.getHospital().getName() : null,
                a.getDoctor() != null ? a.getDoctor().getId() : null,
                a.getDoctor() != null ? a.getDoctor().getFullName() : null,
                a.getTitle(), a.getProviderName(), a.getSpecialty(),
                a.getAppointmentDate(), a.getAppointmentTime(), a.getStatus(),
                a.getLocation(), a.getNotes(), a.getUpdatedAt()
        );
    }

    private ReminderResponse toReminderDto(HealthReminder r) {
        return new ReminderResponse(
                r.getId(), r.getReminderType(), r.getTitle(), r.getDetails(),
                r.getDueDate(), r.getReminderTime(), r.getFrequency(),
                r.isCompleted(), r.getSourceNote(), r.getUpdatedAt()
        );
    }

    private HealthNoteResponse toNoteDto(HealthNote n) {
        return new HealthNoteResponse(n.getId(), n.getTitle(), n.getCategory(), n.getContent(), n.getNoteDate(), n.getUpdatedAt());
    }
}
