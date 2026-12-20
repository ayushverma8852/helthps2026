package com.healthnavigator.service;

import com.healthnavigator.dto.CostDtos.*;
import com.healthnavigator.exception.ApiException;
import com.healthnavigator.exception.ResourceNotFoundException;
import com.healthnavigator.model.Hospital;
import com.healthnavigator.model.MedicalCostItem;
import com.healthnavigator.model.MedicalCostRecord;
import com.healthnavigator.model.Treatment;
import com.healthnavigator.model.User;
import com.healthnavigator.model.enums.HospitalType;
import com.healthnavigator.model.enums.VerificationStatus;
import com.healthnavigator.repository.HospitalRepository;
import com.healthnavigator.repository.MedicalCostRecordRepository;
import com.healthnavigator.repository.TreatmentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

@Service
public class CostEstimatorService {

    public static final String COST_DISCLAIMER =
            "These are indicative estimates, not guaranteed hospital quotations.";

    private final TreatmentRepository treatmentRepository;
    private final MedicalCostRecordRepository costRecordRepository;
    private final HospitalRepository hospitalRepository;
    private final ActivityLogService activityLogService;

    public CostEstimatorService(
            TreatmentRepository treatmentRepository,
            MedicalCostRecordRepository costRecordRepository,
            HospitalRepository hospitalRepository,
            ActivityLogService activityLogService
    ) {
        this.treatmentRepository = treatmentRepository;
        this.costRecordRepository = costRecordRepository;
        this.hospitalRepository = hospitalRepository;
        this.activityLogService = activityLogService;
    }

    public List<TreatmentResponse> getActiveTreatments() {
        return treatmentRepository.findByActiveTrueOrderByNameAsc().stream().map(this::toTreatmentDto).toList();
    }

    public List<TreatmentResponse> getAllTreatmentsForAdmin() {
        return treatmentRepository.findAllByOrderByNameAsc().stream().map(this::toTreatmentDto).toList();
    }

    public List<String> getAvailableCities() {
        return costRecordRepository.findDistinctCities();
    }

    public List<CostRecordResponse> getAllCostRecordsForAdmin() {
        return costRecordRepository.findAllByOrderByLastUpdatedDateDesc().stream()
                .map(this::toCostRecordDto).toList();
    }

    public CostEstimateResponse estimate(Long treatmentId, String city, HospitalType category, String notes) {
        Treatment treatment = treatmentRepository.findById(treatmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Treatment not found."));

        String normalizedCity = (city == null || city.isBlank()) ? "Bhopal" : city.trim();
        List<MedicalCostRecord> matching = costRecordRepository.findEstimates(treatmentId, normalizedCity, category);
        List<MedicalCostRecord> comparison = costRecordRepository.findByTreatmentIdAndCityIgnoreCaseOrderByAvgCostAsc(treatmentId, normalizedCity);

        if (matching.isEmpty()) {
            matching = comparison;
        }

        BigDecimal min = null;
        BigDecimal max = null;
        BigDecimal avg = null;
        if (!matching.isEmpty()) {
            min = matching.stream().map(MedicalCostRecord::getMinCost).min(BigDecimal::compareTo).orElse(BigDecimal.ZERO);
            max = matching.stream().map(MedicalCostRecord::getMaxCost).max(BigDecimal::compareTo).orElse(BigDecimal.ZERO);
            BigDecimal sumAvg = matching.stream().map(MedicalCostRecord::getAvgCost).reduce(BigDecimal.ZERO, BigDecimal::add);
            avg = sumAvg.divide(BigDecimal.valueOf(matching.size()), 0, RoundingMode.HALF_UP);
        }

        return new CostEstimateResponse(
                toTreatmentDto(treatment),
                normalizedCity,
                category,
                notes,
                min,
                avg,
                max,
                "INR",
                COST_DISCLAIMER,
                matching.stream().map(this::toCostRecordDto).toList(),
                comparison.stream().map(this::toCostRecordDto).toList()
        );
    }

    public List<CostRecordResponse> getCostsForComparison(Long treatmentId, List<HospitalType> types, String city) {
        String normalizedCity = (city == null || city.isBlank()) ? "Bhopal" : city.trim();
        return costRecordRepository.findByTreatmentIdAndCityIgnoreCaseOrderByAvgCostAsc(treatmentId, normalizedCity)
                .stream()
                .filter(c -> types == null || types.isEmpty() || types.contains(c.getHospitalCategory()))
                .map(this::toCostRecordDto)
                .toList();
    }

    @Transactional
    public TreatmentResponse createTreatment(TreatmentRequest req, User actor) {
        if (treatmentRepository.findByNameIgnoreCase(req.name().trim()).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "A treatment with this name already exists.");
        }
        Treatment t = new Treatment();
        applyTreatmentFields(t, req);
        Treatment saved = treatmentRepository.save(t);
        activityLogService.log(actor, "TREATMENT_CREATE", "TREATMENT", saved.getId(), "Created treatment: " + saved.getName());
        return toTreatmentDto(saved);
    }

    @Transactional
    public TreatmentResponse updateTreatment(Long id, TreatmentRequest req, User actor) {
        Treatment t = treatmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Treatment not found."));
        applyTreatmentFields(t, req);
        Treatment saved = treatmentRepository.save(t);
        activityLogService.log(actor, "TREATMENT_UPDATE", "TREATMENT", saved.getId(), "Updated treatment: " + saved.getName());
        return toTreatmentDto(saved);
    }

    @Transactional
    public void deleteTreatment(Long id, User actor) {
        Treatment t = treatmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Treatment not found."));
        treatmentRepository.delete(t);
        activityLogService.log(actor, "TREATMENT_DELETE", "TREATMENT", id, "Deleted treatment: " + t.getName());
    }

    @Transactional
    public CostRecordResponse createCostRecord(CostRecordRequest req, User actor) {
        validateRanges(req.minCost(), req.avgCost(), req.maxCost());
        MedicalCostRecord record = new MedicalCostRecord();
        applyCostRecordFields(record, req);
        MedicalCostRecord saved = costRecordRepository.save(record);
        activityLogService.log(actor, "COST_RECORD_CREATE", "COST_RECORD", saved.getId(),
                "Created cost record for " + saved.getTreatment().getName() + " (" + saved.getCity() + ", " + saved.getHospitalCategory() + ")");
        return toCostRecordDto(saved);
    }

    @Transactional
    public CostRecordResponse updateCostRecord(Long id, CostRecordRequest req, User actor) {
        validateRanges(req.minCost(), req.avgCost(), req.maxCost());
        MedicalCostRecord record = costRecordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cost record not found."));
        applyCostRecordFields(record, req);
        MedicalCostRecord saved = costRecordRepository.save(record);
        activityLogService.log(actor, "COST_RECORD_UPDATE", "COST_RECORD", saved.getId(),
                "Updated cost record for " + saved.getTreatment().getName());
        return toCostRecordDto(saved);
    }

    @Transactional
    public void deleteCostRecord(Long id, User actor) {
        MedicalCostRecord record = costRecordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cost record not found."));
        costRecordRepository.delete(record);
        activityLogService.log(actor, "COST_RECORD_DELETE", "COST_RECORD", id,
                "Deleted cost record for " + record.getTreatment().getName());
    }

    private void validateRanges(BigDecimal min, BigDecimal avg, BigDecimal max) {
        if (min.compareTo(avg) > 0 || avg.compareTo(max) > 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Cost values must satisfy: minimum <= average <= maximum.");
        }
    }

    private void applyTreatmentFields(Treatment t, TreatmentRequest req) {
        t.setName(req.name().trim());
        t.setCategory(req.category().trim());
        t.setSpecialty(req.specialty().trim());
        t.setDescription(req.description());
        t.setTypicalDuration(req.typicalDuration());
        t.setFactorsAffectingCost(req.factorsAffectingCost());
        t.setActive(req.active() == null || req.active());
    }

    private void applyCostRecordFields(MedicalCostRecord record, CostRecordRequest req) {
        Treatment treatment = treatmentRepository.findById(req.treatmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Treatment not found."));
        record.setTreatment(treatment);
        if (req.hospitalId() != null) {
            Hospital h = hospitalRepository.findById(req.hospitalId())
                    .orElseThrow(() -> new ResourceNotFoundException("Hospital not found."));
            record.setHospital(h);
        } else {
            record.setHospital(null);
        }
        record.setCity(req.city().trim());
        record.setHospitalCategory(req.hospitalCategory());
        record.setMinCost(req.minCost());
        record.setAvgCost(req.avgCost());
        record.setMaxCost(req.maxCost());
        record.setCurrency(req.currency() != null && !req.currency().isBlank() ? req.currency().trim().toUpperCase() : "INR");
        record.setCostNotes(req.costNotes());
        record.setVerificationStatus(req.verificationStatus() != null ? req.verificationStatus() : VerificationStatus.SAMPLE_DEMO);
        record.setDataSource(req.dataSource().trim());
        record.setLastUpdatedDate(req.lastUpdatedDate() != null ? req.lastUpdatedDate() : LocalDate.now());

        record.getItems().clear();
        if (req.items() != null) {
            for (CostItemRequest itemReq : req.items()) {
                MedicalCostItem item = new MedicalCostItem();
                item.setCostRecord(record);
                item.setCategory(itemReq.category());
                item.setItemName(itemReq.itemName().trim());
                item.setMinAmount(itemReq.minAmount());
                item.setAvgAmount(itemReq.avgAmount());
                item.setMaxAmount(itemReq.maxAmount());
                item.setNotes(itemReq.notes());
                record.getItems().add(item);
            }
        }
    }

    public TreatmentResponse toTreatmentDto(Treatment t) {
        return new TreatmentResponse(
                t.getId(), t.getName(), t.getCategory(), t.getSpecialty(),
                t.getDescription(), t.getTypicalDuration(), t.getFactorsAffectingCost(), t.isActive()
        );
    }

    public CostRecordResponse toCostRecordDto(MedicalCostRecord r) {
        List<CostItemResponse> items = r.getItems().stream()
                .map(i -> new CostItemResponse(i.getId(), i.getCategory(), i.getItemName(), i.getMinAmount(), i.getAvgAmount(), i.getMaxAmount(), i.getNotes()))
                .toList();
        return new CostRecordResponse(
                r.getId(),
                r.getTreatment().getId(),
                r.getTreatment().getName(),
                r.getTreatment().getCategory(),
                r.getHospital() != null ? r.getHospital().getId() : null,
                r.getHospital() != null ? r.getHospital().getName() : null,
                r.getCity(),
                r.getHospitalCategory(),
                r.getMinCost(),
                r.getAvgCost(),
                r.getMaxCost(),
                r.getCurrency(),
                r.getCostNotes(),
                r.getVerificationStatus(),
                r.getDataSource(),
                r.getLastUpdatedDate(),
                items
        );
    }
}
