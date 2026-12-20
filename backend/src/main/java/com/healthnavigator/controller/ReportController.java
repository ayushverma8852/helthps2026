package com.healthnavigator.controller;

import com.healthnavigator.dto.ReportDtos.*;
import com.healthnavigator.security.SecurityUtils;
import com.healthnavigator.service.ReportService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;
    private final SecurityUtils securityUtils;

    public ReportController(ReportService reportService, SecurityUtils securityUtils) {
        this.reportService = reportService;
        this.securityUtils = securityUtils;
    }

    @GetMapping("/status")
    public OcrStatusResponse getStatus() {
        return reportService.getStatus();
    }

    @GetMapping
    public List<ReportResponse> listReports() {
        return reportService.listUserReports(securityUtils.getCurrentUser());
    }

    @GetMapping("/{id}")
    public ReportResponse getReport(@PathVariable Long id) {
        return reportService.getReport(securityUtils.getCurrentUser(), id);
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ReportResponse> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "language", defaultValue = "EN") String language
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reportService.uploadAndProcess(securityUtils.getCurrentUser(), file, language));
    }

    @PutMapping("/{id}/text")
    public ReportResponse updateText(@PathVariable Long id, @RequestBody UpdateTextRequest req) {
        return reportService.updateExtractedText(securityUtils.getCurrentUser(), id, req);
    }

    @PostMapping("/{id}/summarize")
    public ReportResponse summarize(@PathVariable Long id, @RequestBody(required = false) SummarizeRequest req) {
        return reportService.summarizeReport(securityUtils.getCurrentUser(), id, req);
    }

    @DeleteMapping("/{id}")
    public Map<String, String> deleteReport(@PathVariable Long id) {
        reportService.deleteReport(securityUtils.getCurrentUser(), id);
        return Map.of("message", "Medical report and uploaded file permanently deleted.");
    }
}
