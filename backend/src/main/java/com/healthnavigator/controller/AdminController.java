package com.healthnavigator.controller;

import com.healthnavigator.dto.AdminDtos.*;
import com.healthnavigator.dto.AuthDtos.UserResponse;
import com.healthnavigator.dto.CostDtos.*;
import com.healthnavigator.dto.DirectoryDtos.*;
import com.healthnavigator.security.SecurityUtils;
import com.healthnavigator.service.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final DirectoryService directoryService;
    private final CostEstimatorService costEstimatorService;
    private final ActivityLogService activityLogService;
    private final SecurityUtils securityUtils;

    public AdminController(
            AdminService adminService,
            DirectoryService directoryService,
            CostEstimatorService costEstimatorService,
            ActivityLogService activityLogService,
            SecurityUtils securityUtils
    ) {
        this.adminService = adminService;
        this.directoryService = directoryService;
        this.costEstimatorService = costEstimatorService;
        this.activityLogService = activityLogService;
        this.securityUtils = securityUtils;
    }

    @GetMapping("/stats")
    public AdminStatsResponse getStats() {
        return adminService.getStats();
    }

    // --- Users ---
    @GetMapping("/users")
    public List<UserResponse> listUsers(@RequestParam(required = false) String q) {
        return adminService.listUsers(q);
    }

    @PatchMapping("/users/{id}/status")
    public UserResponse toggleUserStatus(@PathVariable Long id, @RequestBody ToggleUserStatusRequest req) {
        return adminService.toggleUserActive(id, req.active(), securityUtils.getCurrentUser());
    }

    // --- Hospitals ---
    @GetMapping("/hospitals")
    public List<HospitalResponse> listHospitals() {
        return directoryService.getAllHospitalsForAdmin();
    }

    @PostMapping("/hospitals")
    public ResponseEntity<HospitalResponse> createHospital(@Valid @RequestBody HospitalRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(directoryService.createHospital(req, securityUtils.getCurrentUser()));
    }

    @PutMapping("/hospitals/{id}")
    public HospitalResponse updateHospital(@PathVariable Long id, @Valid @RequestBody HospitalRequest req) {
        return directoryService.updateHospital(id, req, securityUtils.getCurrentUser());
    }

    @DeleteMapping("/hospitals/{id}")
    public Map<String, String> deleteHospital(@PathVariable Long id) {
        directoryService.deleteHospital(id, securityUtils.getCurrentUser());
        return Map.of("message", "Hospital record deleted.");
    }

    // --- Doctors ---
    @GetMapping("/doctors")
    public List<DoctorResponse> listDoctors() {
        return directoryService.getAllDoctorsForAdmin();
    }

    @PostMapping("/doctors")
    public ResponseEntity<DoctorResponse> createDoctor(@Valid @RequestBody DoctorRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(directoryService.createDoctor(req, securityUtils.getCurrentUser()));
    }

    @PutMapping("/doctors/{id}")
    public DoctorResponse updateDoctor(@PathVariable Long id, @Valid @RequestBody DoctorRequest req) {
        return directoryService.updateDoctor(id, req, securityUtils.getCurrentUser());
    }

    @DeleteMapping("/doctors/{id}")
    public Map<String, String> deleteDoctor(@PathVariable Long id) {
        directoryService.deleteDoctor(id, securityUtils.getCurrentUser());
        return Map.of("message", "Doctor profile deleted.");
    }

    // --- Treatments ---
    @GetMapping("/treatments")
    public List<TreatmentResponse> listTreatments() {
        return costEstimatorService.getAllTreatmentsForAdmin();
    }

    @PostMapping("/treatments")
    public ResponseEntity<TreatmentResponse> createTreatment(@Valid @RequestBody TreatmentRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(costEstimatorService.createTreatment(req, securityUtils.getCurrentUser()));
    }

    @PutMapping("/treatments/{id}")
    public TreatmentResponse updateTreatment(@PathVariable Long id, @Valid @RequestBody TreatmentRequest req) {
        return costEstimatorService.updateTreatment(id, req, securityUtils.getCurrentUser());
    }

    @DeleteMapping("/treatments/{id}")
    public Map<String, String> deleteTreatment(@PathVariable Long id) {
        costEstimatorService.deleteTreatment(id, securityUtils.getCurrentUser());
        return Map.of("message", "Treatment deleted.");
    }

    // --- Cost Records ---
    @GetMapping("/costs")
    public List<CostRecordResponse> listCostRecords() {
        return costEstimatorService.getAllCostRecordsForAdmin();
    }

    @PostMapping("/costs")
    public ResponseEntity<CostRecordResponse> createCostRecord(@Valid @RequestBody CostRecordRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(costEstimatorService.createCostRecord(req, securityUtils.getCurrentUser()));
    }

    @PutMapping("/costs/{id}")
    public CostRecordResponse updateCostRecord(@PathVariable Long id, @Valid @RequestBody CostRecordRequest req) {
        return costEstimatorService.updateCostRecord(id, req, securityUtils.getCurrentUser());
    }

    @DeleteMapping("/costs/{id}")
    public Map<String, String> deleteCostRecord(@PathVariable Long id) {
        costEstimatorService.deleteCostRecord(id, securityUtils.getCurrentUser());
        return Map.of("message", "Cost record deleted.");
    }

    // --- Activity Logs ---
    @GetMapping("/activity")
    public List<ActivityLogResponse> getActivity(@RequestParam(required = false) String actionType) {
        return activityLogService.getByAction(actionType);
    }
}
