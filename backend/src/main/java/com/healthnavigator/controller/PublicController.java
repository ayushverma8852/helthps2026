package com.healthnavigator.controller;

import com.healthnavigator.dto.DirectoryDtos.DirectoryFiltersResponse;
import com.healthnavigator.service.*;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final DirectoryService directoryService;
    private final GroqService groqService;
    private final OcrService ocrService;

    public PublicController(DirectoryService directoryService, GroqService groqService, OcrService ocrService) {
        this.directoryService = directoryService;
        this.groqService = groqService;
        this.ocrService = ocrService;
    }

    @GetMapping("/info")
    public Map<String, Object> getPlatformInfo() {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("name", "HealthNavigator AI");
        info.put("tagline", "Smart Healthcare. Transparent Costs. Better Decisions.");
        info.put("demoCity", "Bhopal, Madhya Pradesh, India");
        info.put("groqConfigured", groqService.isConfigured());
        info.put("tesseractAvailable", ocrService.isTesseractAvailable());
        info.put("emergencyNumbers", List.of(
                Map.of("label", "Ambulance (India)", "number", "108"),
                Map.of("label", "National Emergency", "number", "112")
        ));
        info.put("costDisclaimer", CostEstimatorService.COST_DISCLAIMER);
        info.put("aiDisclaimer", AssistantService.AI_DISCLAIMER);
        info.put("reportDisclaimer", ReportService.REPORT_DISCLAIMER);
        info.put("sampleDataNotice", "Initial Bhopal directory, doctor profiles, and cost ranges are clearly labeled SAMPLE_DEMO records for demonstration purposes.");
        return info;
    }

    @GetMapping("/filters")
    public DirectoryFiltersResponse getFilters() {
        return directoryService.getFilters();
    }
}
