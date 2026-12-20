package com.healthnavigator.service;

import com.healthnavigator.dto.CostDtos.CostRecordResponse;
import com.healthnavigator.dto.DirectoryDtos.*;
import com.healthnavigator.exception.ResourceNotFoundException;
import com.healthnavigator.model.Doctor;
import com.healthnavigator.model.Hospital;
import com.healthnavigator.model.User;
import com.healthnavigator.model.enums.HospitalType;
import com.healthnavigator.model.enums.VerificationStatus;
import com.healthnavigator.repository.DoctorRepository;
import com.healthnavigator.repository.HospitalRepository;
import com.healthnavigator.repository.MedicalCostRecordRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;

@Service
public class DirectoryService {

    private final HospitalRepository hospitalRepository;
    private final DoctorRepository doctorRepository;
    private final MedicalCostRecordRepository costRecordRepository;
    private final CostEstimatorService costEstimatorService;
    private final ActivityLogService activityLogService;

    public DirectoryService(
            HospitalRepository hospitalRepository,
            DoctorRepository doctorRepository,
            MedicalCostRecordRepository costRecordRepository,
            CostEstimatorService costEstimatorService,
            ActivityLogService activityLogService
    ) {
        this.hospitalRepository = hospitalRepository;
        this.doctorRepository = doctorRepository;
        this.costRecordRepository = costRecordRepository;
        this.costEstimatorService = costEstimatorService;
        this.activityLogService = activityLogService;
    }

    public List<HospitalResponse> searchHospitals(
            String q, String city, String area, HospitalType type, String specialty, boolean emergencyOnly
    ) {
        return hospitalRepository.searchHospitals(
                blankToNull(q), blankToNull(city), blankToNull(area), type, blankToNull(specialty), emergencyOnly
        ).stream().map(this::toHospitalDto).toList();
    }

    public List<HospitalResponse> getAllHospitalsForAdmin() {
        return hospitalRepository.findAllByOrderByNameAsc().stream().map(this::toHospitalDto).toList();
    }

    public HospitalDetailResponse getHospitalDetail(Long id) {
        Hospital h = hospitalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hospital not found."));
        List<DoctorResponse> doctors = doctorRepository.findByHospitalIdAndActiveTrueOrderByFullNameAsc(id)
                .stream().map(this::toDoctorDto).toList();
        List<CostRecordResponse> costs = costRecordRepository.findByHospitalId(id)
                .stream().map(costEstimatorService::toCostRecordDto).toList();
        return new HospitalDetailResponse(toHospitalDto(h), doctors, costs);
    }

    public List<HospitalResponse> compareHospitals(List<Long> ids) {
        if (ids == null || ids.isEmpty()) return List.of();
        return hospitalRepository.findAllById(ids).stream()
                .filter(Hospital::isActive)
                .map(this::toHospitalDto)
                .toList();
    }

    public List<DoctorResponse> searchDoctors(
            String q, String specialty, String city, HospitalType hospitalType, String language
    ) {
        return doctorRepository.searchDoctors(
                blankToNull(q), blankToNull(specialty), blankToNull(city), hospitalType, blankToNull(language)
        ).stream().map(this::toDoctorDto).toList();
    }

    public List<DoctorResponse> getAllDoctorsForAdmin() {
        return doctorRepository.findAllByOrderByFullNameAsc().stream().map(this::toDoctorDto).toList();
    }

    public DoctorResponse getDoctorById(Long id) {
        Doctor d = doctorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor profile not found."));
        return toDoctorDto(d);
    }

    public DirectoryFiltersResponse getFilters() {
        return new DirectoryFiltersResponse(
                hospitalRepository.findDistinctCities(),
                hospitalRepository.findDistinctAreas(),
                hospitalRepository.findDistinctSpecialties(),
                doctorRepository.findDistinctSpecialties(),
                Arrays.asList(HospitalType.values())
        );
    }

    @Transactional
    public HospitalResponse createHospital(HospitalRequest req, User actor) {
        Hospital h = new Hospital();
        applyHospitalFields(h, req);
        Hospital saved = hospitalRepository.save(h);
        activityLogService.log(actor, "HOSPITAL_CREATE", "HOSPITAL", saved.getId(), "Created hospital record: " + saved.getName());
        return toHospitalDto(saved);
    }

    @Transactional
    public HospitalResponse updateHospital(Long id, HospitalRequest req, User actor) {
        Hospital h = hospitalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hospital not found."));
        applyHospitalFields(h, req);
        Hospital saved = hospitalRepository.save(h);
        activityLogService.log(actor, "HOSPITAL_UPDATE", "HOSPITAL", saved.getId(), "Updated hospital record: " + saved.getName());
        return toHospitalDto(saved);
    }

    @Transactional
    public void deleteHospital(Long id, User actor) {
        Hospital h = hospitalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hospital not found."));
        hospitalRepository.delete(h);
        activityLogService.log(actor, "HOSPITAL_DELETE", "HOSPITAL", id, "Deleted hospital record: " + h.getName());
    }

    @Transactional
    public DoctorResponse createDoctor(DoctorRequest req, User actor) {
        Doctor d = new Doctor();
        applyDoctorFields(d, req);
        Doctor saved = doctorRepository.save(d);
        activityLogService.log(actor, "DOCTOR_CREATE", "DOCTOR", saved.getId(), "Created doctor profile: " + saved.getFullName());
        return toDoctorDto(saved);
    }

    @Transactional
    public DoctorResponse updateDoctor(Long id, DoctorRequest req, User actor) {
        Doctor d = doctorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor profile not found."));
        applyDoctorFields(d, req);
        Doctor saved = doctorRepository.save(d);
        activityLogService.log(actor, "DOCTOR_UPDATE", "DOCTOR", saved.getId(), "Updated doctor profile: " + saved.getFullName());
        return toDoctorDto(saved);
    }

    @Transactional
    public void deleteDoctor(Long id, User actor) {
        Doctor d = doctorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor profile not found."));
        doctorRepository.delete(d);
        activityLogService.log(actor, "DOCTOR_DELETE", "DOCTOR", id, "Deleted doctor profile: " + d.getFullName());
    }

    private void applyHospitalFields(Hospital h, HospitalRequest req) {
        h.setName(req.name().trim());
        h.setHospitalType(req.hospitalType());
        h.setCity(req.city().trim());
        h.setArea(blankToNull(req.area()));
        h.setAddress(blankToNull(req.address()));
        h.setLatitude(req.latitude());
        h.setLongitude(req.longitude());
        h.setPhone(blankToNull(req.phone()));
        h.setEmail(blankToNull(req.email()));
        h.setWebsite(blankToNull(req.website()));
        h.setEmergencyAvailable(req.emergencyAvailable());
        h.setOpen24x7(req.open24x7());
        h.setSpecialties(req.specialties() != null ? new LinkedHashSet<>(req.specialties()) : new LinkedHashSet<>());
        h.setFacilities(req.facilities() != null ? new LinkedHashSet<>(req.facilities()) : new LinkedHashSet<>());
        h.setDescription(blankToNull(req.description()));
        VerificationStatus status = req.verificationStatus() != null ? req.verificationStatus() : VerificationStatus.SAMPLE_DEMO;
        h.setVerificationStatus(status);
        h.setDataSource(blankToNull(req.dataSource()) != null ? req.dataSource().trim() : "Admin Entry");
        h.setLastVerifiedAt(req.lastVerifiedAt() != null ? req.lastVerifiedAt() : LocalDate.now());
        h.setActive(req.active() == null || req.active());
    }

    private void applyDoctorFields(Doctor d, DoctorRequest req) {
        if (req.hospitalId() != null) {
            Hospital h = hospitalRepository.findById(req.hospitalId())
                    .orElseThrow(() -> new ResourceNotFoundException("Selected hospital not found."));
            d.setHospital(h);
        } else {
            d.setHospital(null);
        }
        d.setFullName(req.fullName().trim());
        d.setSpecialty(req.specialty().trim());
        d.setQualifications(blankToNull(req.qualifications()));
        d.setExperienceYears(req.experienceYears());
        d.setLanguagesSpoken(blankToNull(req.languagesSpoken()));
        d.setConsultationFeeMin(req.consultationFeeMin());
        d.setConsultationFeeMax(req.consultationFeeMax());
        d.setAvailabilitySchedule(blankToNull(req.availabilitySchedule()));
        d.setContactInfo(blankToNull(req.contactInfo()));
        d.setBio(blankToNull(req.bio()));
        d.setVerificationStatus(req.verificationStatus() != null ? req.verificationStatus() : VerificationStatus.SAMPLE_DEMO);
        d.setDataSource(blankToNull(req.dataSource()) != null ? req.dataSource().trim() : "Admin Entry");
        d.setActive(req.active() == null || req.active());
    }

    public HospitalResponse toHospitalDto(Hospital h) {
        return new HospitalResponse(
                h.getId(), h.getName(), h.getHospitalType(), h.getCity(), h.getArea(),
                h.getAddress(), h.getLatitude(), h.getLongitude(), h.getPhone(), h.getEmail(),
                h.getWebsite(), h.isEmergencyAvailable(), h.isOpen24x7(),
                new LinkedHashSet<>(h.getSpecialties()), new LinkedHashSet<>(h.getFacilities()),
                h.getDescription(), h.getVerificationStatus(), h.getDataSource(),
                h.getLastVerifiedAt(), h.isActive()
        );
    }

    public DoctorResponse toDoctorDto(Doctor d) {
        Hospital h = d.getHospital();
        return new DoctorResponse(
                d.getId(),
                h != null ? h.getId() : null,
                h != null ? h.getName() : null,
                h != null ? h.getCity() : null,
                h != null ? h.getArea() : null,
                h != null ? h.getHospitalType() : null,
                d.getFullName(), d.getSpecialty(), d.getQualifications(), d.getExperienceYears(),
                d.getLanguagesSpoken(), d.getConsultationFeeMin(), d.getConsultationFeeMax(),
                d.getAvailabilitySchedule(), d.getContactInfo(), d.getBio(),
                d.getVerificationStatus(), d.getDataSource(), d.isActive()
        );
    }

    private String blankToNull(String val) {
        if (val == null) return null;
        String t = val.trim();
        return t.isEmpty() ? null : t;
    }
}
