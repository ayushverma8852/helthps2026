package com.healthnavigator.dto;

import com.healthnavigator.model.enums.CostItemCategory;
import com.healthnavigator.model.enums.HospitalType;
import com.healthnavigator.model.enums.VerificationStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class CostDtos {
    private CostDtos() {}

    public record TreatmentResponse(
            Long id,
            String name,
            String category,
            String specialty,
            String description,
            String typicalDuration,
            String factorsAffectingCost,
            boolean active
    ) {}

    public record TreatmentRequest(
            @NotBlank(message = "Treatment name is required")
            String name,
            @NotBlank(message = "Category is required")
            String category,
            @NotBlank(message = "Specialty is required")
            String specialty,
            String description,
            String typicalDuration,
            String factorsAffectingCost,
            Boolean active
    ) {}

    public record CostItemResponse(
            Long id,
            CostItemCategory category,
            String itemName,
            BigDecimal minAmount,
            BigDecimal avgAmount,
            BigDecimal maxAmount,
            String notes
    ) {}

    public record CostItemRequest(
            @NotNull CostItemCategory category,
            @NotBlank String itemName,
            @NotNull @DecimalMin("0.0") BigDecimal minAmount,
            @NotNull @DecimalMin("0.0") BigDecimal avgAmount,
            @NotNull @DecimalMin("0.0") BigDecimal maxAmount,
            String notes
    ) {}

    public record CostRecordResponse(
            Long id,
            Long treatmentId,
            String treatmentName,
            String treatmentCategory,
            Long hospitalId,
            String hospitalName,
            String city,
            HospitalType hospitalCategory,
            BigDecimal minCost,
            BigDecimal avgCost,
            BigDecimal maxCost,
            String currency,
            String costNotes,
            VerificationStatus verificationStatus,
            String dataSource,
            LocalDate lastUpdatedDate,
            List<CostItemResponse> items
    ) {}

    public record CostRecordRequest(
            @NotNull(message = "Treatment is required")
            Long treatmentId,
            Long hospitalId,
            @NotBlank(message = "City is required")
            String city,
            @NotNull(message = "Hospital category is required")
            HospitalType hospitalCategory,
            @NotNull @DecimalMin("0.0") BigDecimal minCost,
            @NotNull @DecimalMin("0.0") BigDecimal avgCost,
            @NotNull @DecimalMin("0.0") BigDecimal maxCost,
            String currency,
            String costNotes,
            VerificationStatus verificationStatus,
            @NotBlank(message = "Data source label is required")
            String dataSource,
            LocalDate lastUpdatedDate,
            @Valid List<CostItemRequest> items
    ) {}

    public record CostEstimateResponse(
            TreatmentResponse treatment,
            String city,
            HospitalType selectedCategory,
            String optionalNotes,
            BigDecimal estimatedMin,
            BigDecimal estimatedAvg,
            BigDecimal estimatedMax,
            String currency,
            String disclaimer,
            List<CostRecordResponse> matchingRecords,
            List<CostRecordResponse> categoryComparison
    ) {}
}
