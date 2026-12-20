package com.healthnavigator.controller;

import com.healthnavigator.dto.CostDtos.*;
import com.healthnavigator.model.enums.HospitalType;
import com.healthnavigator.service.CostEstimatorService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/costs")
public class CostController {

    private final CostEstimatorService costEstimatorService;

    public CostController(CostEstimatorService costEstimatorService) {
        this.costEstimatorService = costEstimatorService;
    }

    @GetMapping("/treatments")
    public List<TreatmentResponse> getTreatments() {
        return costEstimatorService.getActiveTreatments();
    }

    @GetMapping("/cities")
    public List<String> getCities() {
        return costEstimatorService.getAvailableCities();
    }

    @GetMapping("/estimate")
    public CostEstimateResponse estimate(
            @RequestParam Long treatmentId,
            @RequestParam(defaultValue = "Bhopal") String city,
            @RequestParam(required = false) HospitalType category,
            @RequestParam(required = false) String notes
    ) {
        return costEstimatorService.estimate(treatmentId, city, category, notes);
    }

    @GetMapping("/compare")
    public List<CostRecordResponse> compare(
            @RequestParam Long treatmentId,
            @RequestParam(defaultValue = "Bhopal") String city,
            @RequestParam(required = false) List<HospitalType> types
    ) {
        return costEstimatorService.getCostsForComparison(treatmentId, types, city);
    }
}
