package com.healthnavigator.dto;

import com.healthnavigator.model.enums.HospitalType;
import com.healthnavigator.model.enums.VerificationStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

public final class DirectoryDtos {
    private DirectoryDtos() {}

    public record HospitalResponse(
            Long id,
            String name,
            HospitalType hospitalType,
            String city,
            String area,
            String address,
            BigDecimal latitude,
            BigDecimal longitude,
            String phone,
            String email,
            String website,
            boolean emergencyAvailable,
            boolean open24x7,
            Set<String> specialties,
            Set<String> facilities,
            String description,
            VerificationStatus verificationStatus,
            String dataSource,
            LocalDate lastVerifiedAt,
            boolean active
    ) {}

    public record HospitalRequest(
            @NotBlank(message = "Hospital name is required")
            String name,
            @NotNull(message = "Hospital type is required")
            HospitalType hospitalType,
            @NotBlank(message = "City is required")
            String city,
            String area,
            String address,
            BigDecimal latitude,
            BigDecimal longitude,
            String phone,
            String email,
            String website,
            boolean emergencyAvailable,
            boolean open24x7,
            Set<String> specialties,
            Set<String> facilities,
            String description,
            VerificationStatus verificationStatus,
            String dataSource,
            LocalDate lastVerifiedAt,
            Boolean active
    ) {}

    public record DoctorResponse(
            Long id,
            Long hospitalId,
            String hospitalName,
            String hospitalCity,
            String hospitalArea,
            HospitalType hospitalType,
            String fullName,
            String specialty,
            String qualifications,
            Integer experienceYears,
            String languagesSpoken,
            BigDecimal consultationFeeMin,
            BigDecimal consultationFeeMax,
            String availabilitySchedule,
            String contactInfo,
            String bio,
            VerificationStatus verificationStatus,
            String dataSource,
            boolean active
    ) {}

    public record DoctorRequest(
            Long hospitalId,
            @NotBlank(message = "Doctor name is required")
            String fullName,
            @NotBlank(message = "Specialty is required")
            String specialty,
            String qualifications,
            Integer experienceYears,
            String languagesSpoken,
            BigDecimal consultationFeeMin,
            BigDecimal consultationFeeMax,
            String availabilitySchedule,
            String contactInfo,
            String bio,
            VerificationStatus verificationStatus,
            String dataSource,
            Boolean active
    ) {}

    public record HospitalDetailResponse(
            HospitalResponse hospital,
            List<DoctorResponse> doctors,
            List<CostDtos.CostRecordResponse> sampleCostRecords
    ) {}

    public record DirectoryFiltersResponse(
            List<String> cities,
            List<String> areas,
            List<String> hospitalSpecialties,
            List<String> doctorSpecialties,
            List<HospitalType> hospitalTypes
    ) {}
}
