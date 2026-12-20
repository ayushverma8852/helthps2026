package com.healthnavigator.dto;

import com.healthnavigator.model.enums.OcrStatus;
import java.time.LocalDateTime;
import java.util.List;

public final class ReportDtos {
    private ReportDtos() {}

    public record PreservedValueDto(
            String parameter,
            String value,
            String unit,
            String referenceRange,
            String rawLine
    ) {}

    public record TerminologyDto(
            String term,
            String explanation
    ) {}

    public record ReportResponse(
            Long id,
            String originalFilename,
            String contentType,
            long fileSizeBytes,
            String ocrEngine,
            OcrStatus ocrStatus,
            Double ocrConfidence,
            String extractedText,
            String uncertaintyFlags,
            String summaryText,
            List<TerminologyDto> terminology,
            List<PreservedValueDto> preservedValues,
            List<String> questionsForDoctor,
            String language,
            LocalDateTime retentionExpiresAt,
            LocalDateTime createdAt,
            boolean tesseractAvailable,
            boolean groqConfigured,
            String disclaimer
    ) {}

    public record UpdateTextRequest(
            String extractedText,
            String language
    ) {}

    public record SummarizeRequest(
            String extractedText,
            String language
    ) {}

    public record OcrStatusResponse(
            boolean tesseractAvailable,
            String tesseractCommand,
            boolean groqConfigured,
            int retentionDays,
            long maxFileBytes
    ) {}
}
