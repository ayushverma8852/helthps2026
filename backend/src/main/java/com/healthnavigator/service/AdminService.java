package com.healthnavigator.service;

import com.healthnavigator.dto.AdminDtos.AdminStatsResponse;
import com.healthnavigator.dto.AuthDtos.UserResponse;
import com.healthnavigator.exception.ApiException;
import com.healthnavigator.exception.ResourceNotFoundException;
import com.healthnavigator.model.User;
import com.healthnavigator.model.enums.HospitalType;
import com.healthnavigator.model.enums.VerificationStatus;
import com.healthnavigator.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final HospitalRepository hospitalRepository;
    private final DoctorRepository doctorRepository;
    private final TreatmentRepository treatmentRepository;
    private final MedicalCostRecordRepository costRecordRepository;
    private final MedicalReportRepository reportRepository;
    private final ActivityLogService activityLogService;
    private final AuthService authService;

    public AdminService(
            UserRepository userRepository,
            HospitalRepository hospitalRepository,
            DoctorRepository doctorRepository,
            TreatmentRepository treatmentRepository,
            MedicalCostRecordRepository costRecordRepository,
            MedicalReportRepository reportRepository,
            ActivityLogService activityLogService,
            AuthService authService
    ) {
        this.userRepository = userRepository;
        this.hospitalRepository = hospitalRepository;
        this.doctorRepository = doctorRepository;
        this.treatmentRepository = treatmentRepository;
        this.costRecordRepository = costRecordRepository;
        this.reportRepository = reportRepository;
        this.activityLogService = activityLogService;
        this.authService = authService;
    }

    public AdminStatsResponse getStats() {
        Map<String, Long> hospitalsByType = new LinkedHashMap<>();
        for (HospitalType type : HospitalType.values()) {
            hospitalsByType.put(type.name(), hospitalRepository.countByHospitalType(type));
        }

        Map<String, Long> costByVerification = new LinkedHashMap<>();
        for (VerificationStatus st : VerificationStatus.values()) {
            costByVerification.put(st.name(), costRecordRepository.countByVerificationStatus(st));
        }

        long sampleDemo = hospitalRepository.countByVerificationStatus(VerificationStatus.SAMPLE_DEMO)
                + doctorRepository.countByVerificationStatus(VerificationStatus.SAMPLE_DEMO)
                + costRecordRepository.countByVerificationStatus(VerificationStatus.SAMPLE_DEMO);
        long pending = hospitalRepository.countByVerificationStatus(VerificationStatus.PENDING_REVIEW)
                + doctorRepository.countByVerificationStatus(VerificationStatus.PENDING_REVIEW)
                + costRecordRepository.countByVerificationStatus(VerificationStatus.PENDING_REVIEW);
        long verified = hospitalRepository.countByVerificationStatus(VerificationStatus.VERIFIED)
                + doctorRepository.countByVerificationStatus(VerificationStatus.VERIFIED)
                + costRecordRepository.countByVerificationStatus(VerificationStatus.VERIFIED);

        return new AdminStatsResponse(
                userRepository.count(),
                userRepository.countByActiveTrue(),
                hospitalRepository.count(),
                doctorRepository.count(),
                treatmentRepository.count(),
                costRecordRepository.count(),
                reportRepository.count(),
                sampleDemo,
                pending,
                verified,
                hospitalsByType,
                costByVerification,
                activityLogService.getRecent(15)
        );
    }

    public List<UserResponse> listUsers(String q) {
        List<User> users = (q == null || q.isBlank())
                ? userRepository.findAllByOrderByCreatedAtDesc()
                : userRepository.findByFullNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrderByCreatedAtDesc(q.trim(), q.trim());
        return users.stream().map(authService::toUserResponse).toList();
    }

    @Transactional
    public UserResponse toggleUserActive(Long userId, boolean active, User actor) {
        if (actor.getId().equals(userId) && !active) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Administrators cannot deactivate their own account.");
        }
        User target = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        target.setActive(active);
        User saved = userRepository.save(target);
        activityLogService.log(actor, active ? "USER_ACTIVATE" : "USER_DEACTIVATE", "USER", userId,
                (active ? "Activated" : "Deactivated") + " user account: " + saved.getEmail());
        return authService.toUserResponse(saved);
    }
}
