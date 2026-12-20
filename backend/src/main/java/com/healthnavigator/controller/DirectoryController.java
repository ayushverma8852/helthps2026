package com.healthnavigator.controller;

import com.healthnavigator.dto.DirectoryDtos.*;
import com.healthnavigator.model.enums.HospitalType;
import com.healthnavigator.service.DirectoryService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class DirectoryController {

    private final DirectoryService directoryService;

    public DirectoryController(DirectoryService directoryService) {
        this.directoryService = directoryService;
    }

    @GetMapping("/hospitals")
    public List<HospitalResponse> searchHospitals(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String area,
            @RequestParam(required = false) HospitalType type,
            @RequestParam(required = false) String specialty,
            @RequestParam(defaultValue = "false") boolean emergencyOnly
    ) {
        return directoryService.searchHospitals(q, city, area, type, specialty, emergencyOnly);
    }

    @GetMapping("/hospitals/compare")
    public List<HospitalResponse> compareHospitals(@RequestParam List<Long> ids) {
        return directoryService.compareHospitals(ids);
    }

    @GetMapping("/hospitals/{id}")
    public HospitalDetailResponse getHospitalDetail(@PathVariable Long id) {
        return directoryService.getHospitalDetail(id);
    }

    @GetMapping("/doctors")
    public List<DoctorResponse> searchDoctors(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String specialty,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) HospitalType hospitalType,
            @RequestParam(required = false) String language
    ) {
        return directoryService.searchDoctors(q, specialty, city, hospitalType, language);
    }

    @GetMapping("/doctors/{id}")
    public DoctorResponse getDoctor(@PathVariable Long id) {
        return directoryService.getDoctorById(id);
    }
}
