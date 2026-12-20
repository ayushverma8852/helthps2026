package com.healthnavigator.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.healthnavigator.config.AppProperties;
import com.healthnavigator.dto.ReportDtos.*;
import com.healthnavigator.exception.ApiException;
import com.healthnavigator.exception.ResourceNotFoundException;
import com.healthnavigator.model.MedicalReport;
import com.healthnavigator.model.User;
import com.healthnavigator.model.enums.OcrStatus;
import com.healthnavigator.repository.MedicalReportRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class ReportService {

    private static final Logger log = LoggerFactory.getLogger(ReportService.class);

    public static final String REPORT_DISCLAIMER =
            "AI report summaries are educational aids only—NOT a definitive medical diagnosis. Always review the original report and every numeric value with a qualified doctor.";

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("png", "jpg", "jpeg", "webp", "pdf");
    private static final Map<String, String> EXT_TO_CONTENT_TYPE = Map.of(
            "png", "image/png",
            "jpg", "image/jpeg",
            "jpeg", "image/jpeg",
            "webp", "image/webp",
            "pdf", "application/pdf"
    );

    // Captures common lab lines like: "Hemoglobin 11.2 g/dL 12.0 - 15.5", "WBC Count 11.8 10^3/uL 4.0-11.0", or "Glucose: 98 mg/dL (70-100)"
    private static final Pattern LAB_VALUE_PATTERN = Pattern.compile(
            "^\\s*([A-Za-z][A-Za-z0-9\\s\\-/(),.%]{1,42}?)\\s*[:\\-\\s]\\s*"
                    + "([<>]?\\d+(?:\\.\\d+)?)\\s*"
                    + "((?:[xX×]\\s*)?10[\\^*eE]\\d+(?:/[a-zA-Z0-9μµ³\\^]+)?|[a-zA-Z/%μµ]+(?:/[a-zA-Z0-9μµ³\\^]+)?)?"
                    + "(?:\\s*(?:\\(|(?i:ref)[:\\s]*)?\\s*(\\d+(?:\\.\\d+)?\\s*(?:[\\-–]|\\bto\\b)\\s*\\d+(?:\\.\\d+)?|[<>]\\s*\\d+(?:\\.\\d+)?)\\s*\\)?)?\\s*$"
    );

    private final AppProperties props;
    private final MedicalReportRepository reportRepository;
    private final OcrService ocrService;
    private final GroqService groqService;
    private final ObjectMapper objectMapper;
    private final ActivityLogService activityLogService;

    public ReportService(
            AppProperties props,
            MedicalReportRepository reportRepository,
            OcrService ocrService,
            GroqService groqService,
            ObjectMapper objectMapper,
            ActivityLogService activityLogService
    ) {
        this.props = props;
        this.reportRepository = reportRepository;
        this.ocrService = ocrService;
        this.groqService = groqService;
        this.objectMapper = objectMapper;
        this.activityLogService = activityLogService;
    }

    public OcrStatusResponse getStatus() {
        return new OcrStatusResponse(
                ocrService.isTesseractAvailable(),
                props.getOcr().getTesseractCmd(),
                groqService.isConfigured(),
                props.getUploads().getRetentionDays(),
                props.getUploads().getMaxFileBytes()
        );
    }

    public List<ReportResponse> listUserReports(User user) {
        return reportRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream().map(this::toDto).toList();
    }

    public ReportResponse getReport(User user, Long id) {
        MedicalReport report = reportRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Report not found."));
        return toDto(report);
    }

    @Transactional
    public ReportResponse uploadAndProcess(User user, MultipartFile file, String language) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please select a medical report file (PNG, JPG, WEBP, or PDF).");
        }
        if (file.getSize() > props.getUploads().getMaxFileBytes()) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "File exceeds the 10 MB upload limit.");
        }

        String originalName = sanitizeOriginalFilename(file.getOriginalFilename());
        String ext = getExtension(originalName);
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported file type. Allowed formats: PNG, JPG, JPEG, WEBP, PDF.");
        }

        byte[] header = readHeaderBytes(file, 16);
        if (!matchesMagicBytes(ext, header)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "File content does not match the declared file type.");
        }

        Path uploadRoot = resolveUploadRoot();
        String storedName = UUID.randomUUID() + "." + ext;
        Path targetPath = uploadRoot.resolve(storedName).normalize();
        if (!targetPath.startsWith(uploadRoot)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid file storage path.");
        }

        try {
            Files.createDirectories(uploadRoot);
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            log.error("Failed to save uploaded report: {}", ex.getMessage());
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not store uploaded file securely.");
        }

        String contentType = EXT_TO_CONTENT_TYPE.get(ext);
        OcrService.OcrResult ocrResult = ocrService.extractText(targetPath, contentType);
        List<PreservedValueDto> values = extractPreservedValues(ocrResult.extractedText());

        MedicalReport report = new MedicalReport();
        report.setUser(user);
        report.setOriginalFilename(originalName);
        report.setStoredFilename(storedName);
        report.setContentType(contentType);
        report.setFileSizeBytes(file.getSize());
        report.setOcrEngine(ocrResult.engine());
        report.setOcrStatus(ocrResult.status());
        report.setOcrConfidence(ocrResult.confidence());
        report.setExtractedText(ocrResult.extractedText());
        report.setUncertaintyFlags(ocrResult.uncertaintyFlags());
        report.setPreservedValuesJson(writeJson(values));
        report.setLanguage(normalizeLang(language != null ? language : user.getPreferredLanguage()));
        report.setRetentionExpiresAt(LocalDateTime.now().plusDays(props.getUploads().getRetentionDays()));

        MedicalReport saved = reportRepository.save(report);
        activityLogService.log(user, "REPORT_UPLOAD", "REPORT", saved.getId(),
                "Uploaded medical report for OCR processing (status: " + saved.getOcrStatus() + ")");
        return toDto(saved);
    }

    @Transactional
    public ReportResponse updateExtractedText(User user, Long id, UpdateTextRequest req) {
        MedicalReport report = reportRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Report not found."));
        String updated = req.extractedText() == null ? "" : req.extractedText();
        if (updated.length() > 100_000) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Extracted text exceeds the 100,000 character limit.");
        }
        report.setExtractedText(updated);
        if (req.language() != null) {
            report.setLanguage(normalizeLang(req.language()));
        }
        report.setPreservedValuesJson(writeJson(extractPreservedValues(updated)));
        if (report.getOcrStatus() == OcrStatus.TESSERACT_UNAVAILABLE || report.getOcrStatus() == OcrStatus.NO_TEXT_FOUND) {
            if (!updated.isBlank()) {
                report.setOcrStatus(OcrStatus.PARTIAL_UNCERTAINTY);
                report.setUncertaintyFlags("Text was manually entered or edited by the user; verify values carefully against the original document.");
            }
        }
        return toDto(reportRepository.save(report));
    }

    @Transactional
    public ReportResponse summarizeReport(User user, Long id, SummarizeRequest req) {
        MedicalReport report = reportRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Report not found."));

        String sourceText = (req != null && req.extractedText() != null && !req.extractedText().isBlank())
                ? req.extractedText().trim()
                : (report.getExtractedText() != null ? report.getExtractedText().trim() : "");

        if (sourceText.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "No extracted text is available to summarize yet. Review or enter text first.");
        }

        String lang = normalizeLang(req != null && req.language() != null ? req.language() : report.getLanguage());
        report.setExtractedText(sourceText);
        report.setLanguage(lang);

        List<PreservedValueDto> localValues = extractPreservedValues(sourceText);
        report.setPreservedValuesJson(writeJson(localValues));

        if (!groqService.isConfigured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "GROQ_API_KEY is not configured on the backend server. Extracted text and detected numbers are preserved so you can review them, or configure GROQ_API_KEY to enable plain-language AI summaries.");
        }

        String langInstruction = "HI".equals(lang)
                ? "Write plainLanguageSummary, explanations, and questionsForDoctor in clear simple Hindi (keeping original test names, numbers, and units untouched)."
                : "Write in clear, simple English while keeping original numbers, units, and reference ranges untouched.";

        String systemPrompt = """
                You are HealthNavigator AI summarizing OCR-extracted medical report text for a patient in India.
                STRICT SAFETY & ACCURACY RULES:
                1. NEVER change, round, invent, or omit numerical values, units, or reference ranges from the source text.
                2. NEVER state a confirmed/definitive medical diagnosis or prescribe medicines.
                3. Explicitly flag any text that looks garbled, incomplete, or OCR-uncertain.
                4. %s
                Respond ONLY with a valid JSON object matching this exact schema (no markdown fences):
                {
                  "plainLanguageSummary": "short, calm summary in plain language",
                  "terminology": [{"term": "medical term", "explanation": "simple explanation"}],
                  "uncertaintyNotes": "any OCR uncertainties or unreadable items found, or empty string",
                  "questionsForDoctor": ["question 1", "question 2", "question 3"]
                }
                """.formatted(langInstruction);

        String userPrompt = "OCR Uncertainty Metadata: "
                + (report.getUncertaintyFlags() != null ? report.getUncertaintyFlags() : "None")
                + "\n\nExtracted Medical Report Text (preserve every number/unit/reference range faithfully):\n"
                + (sourceText.length() > 8000 ? sourceText.substring(0, 8000) : sourceText);

        String raw = groqService.chatCompletion(
                List.of(Map.of("role", "system", "content", systemPrompt), Map.of("role", "user", "content", userPrompt)),
                0.2,
                2000
        );

        String cleanedJson = stripCodeFences(raw);
        try {
            JsonNode node = objectMapper.readTree(cleanedJson);
            report.setSummaryText(node.path("plainLanguageSummary").asText(raw));
            report.setTerminologyJson(writeJson(node.path("terminology")));
            report.setQuestionsForDoctorJson(writeJson(node.path("questionsForDoctor")));
            String aiUncertainty = node.path("uncertaintyNotes").asText("").trim();
            if (!aiUncertainty.isBlank()) {
                String existingFlags = report.getUncertaintyFlags();
                if (existingFlags == null || existingFlags.isBlank()) {
                    report.setUncertaintyFlags(aiUncertainty);
                } else if (!existingFlags.contains(aiUncertainty)) {
                    report.setUncertaintyFlags(existingFlags + " | AI Note: " + aiUncertainty);
                }
            }
        } catch (Exception parseEx) {
            report.setSummaryText(raw);
        }

        activityLogService.log(user, "REPORT_SUMMARIZE", "REPORT", report.getId(),
                "Generated plain-language summary for medical report #" + report.getId());
        return toDto(reportRepository.save(report));
    }

    @Transactional
    public void deleteReport(User user, Long id) {
        MedicalReport report = reportRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Report not found."));
        deleteStoredFile(report.getStoredFilename());
        reportRepository.delete(report);
        activityLogService.log(user, "REPORT_DELETE", "REPORT", id, "Permanently deleted medical report and stored file #" + id);
    }

    /**
     * Automatically purges reports that have exceeded the configured retention policy window.
     */
    @Scheduled(cron = "0 0 3 * * *")
    @Transactional
    public void purgeExpiredReports() {
        List<MedicalReport> expired = reportRepository.findByRetentionExpiresAtBefore(LocalDateTime.now());
        for (MedicalReport report : expired) {
            deleteStoredFile(report.getStoredFilename());
            reportRepository.delete(report);
        }
        if (!expired.isEmpty()) {
            log.info("Retention policy purge removed {} expired medical report(s).", expired.size());
        }
    }

    private void deleteStoredFile(String storedFilename) {
        try {
            Path root = resolveUploadRoot();
            Path target = root.resolve(storedFilename).normalize();
            if (target.startsWith(root)) {
                Files.deleteIfExists(target);
            }
        } catch (IOException ex) {
            log.warn("Could not delete stored report file {}: {}", storedFilename, ex.getMessage());
        }
    }

    private Path resolveUploadRoot() {
        return Paths.get(props.getUploads().getDir()).toAbsolutePath().normalize();
    }

    private String sanitizeOriginalFilename(String raw) {
        if (raw == null || raw.isBlank()) return "report";
        String base = Paths.get(raw).getFileName().toString();
        base = base.replaceAll("[^a-zA-Z0-9._\\- ]", "_");
        return base.length() > 180 ? base.substring(0, 180) : base;
    }

    private String getExtension(String filename) {
        int idx = filename.lastIndexOf('.');
        if (idx < 0 || idx == filename.length() - 1) return "";
        return filename.substring(idx + 1).toLowerCase(Locale.ROOT);
    }

    private byte[] readHeaderBytes(MultipartFile file, int count) {
        try (InputStream in = file.getInputStream()) {
            byte[] buf = new byte[count];
            int n = in.read(buf);
            return n > 0 ? Arrays.copyOf(buf, n) : new byte[0];
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Could not inspect uploaded file.");
        }
    }

    private boolean matchesMagicBytes(String ext, byte[] h) {
        if (h.length < 4) return false;
        return switch (ext) {
            case "pdf" -> h[0] == 0x25 && h[1] == 0x50 && h[2] == 0x44 && h[3] == 0x46; // %PDF
            case "png" -> (h[0] & 0xFF) == 0x89 && h[1] == 0x50 && h[2] == 0x4E && h[3] == 0x47;
            case "jpg", "jpeg" -> (h[0] & 0xFF) == 0xFF && (h[1] & 0xFF) == 0xD8 && (h[2] & 0xFF) == 0xFF;
            case "webp" -> h.length >= 12 && h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F'
                    && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P';
            default -> false;
        };
    }

    List<PreservedValueDto> extractPreservedValues(String text) {
        List<PreservedValueDto> result = new ArrayList<>();
        if (text == null || text.isBlank()) return result;
        for (String line : text.split("\\r?\\n")) {
            String trimmed = line.trim();
            if (trimmed.length() < 4 || trimmed.length() > 140) continue;
            Matcher m = LAB_VALUE_PATTERN.matcher(trimmed);
            if (m.matches()) {
                String param = m.group(1).trim();
                String val = m.group(2).trim();
                String unit = m.group(3) != null ? m.group(3).trim() : "";
                String ref = m.group(4) != null ? m.group(4).trim() : "";
                // Skip obvious dates like "2026-12-20" or header page numbers
                if (param.toLowerCase().contains("page") || param.matches("^\\d+$")) continue;
                result.add(new PreservedValueDto(param, val, unit, ref, trimmed));
            }
            if (result.size() >= 60) break;
        }
        return result;
    }

    private String stripCodeFences(String text) {
        String t = text.trim();
        if (t.startsWith("```")) {
            int firstNewline = t.indexOf('\n');
            if (firstNewline > 0) t = t.substring(firstNewline + 1);
            if (t.endsWith("```")) t = t.substring(0, t.length() - 3);
        }
        return t.trim();
    }

    private String writeJson(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception ex) {
            return "[]";
        }
    }

    private <T> List<T> readJsonList(String json, TypeReference<List<T>> typeRef) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return objectMapper.readValue(json, typeRef);
        } catch (Exception ex) {
            return List.of();
        }
    }

    private String normalizeLang(String lang) {
        return lang != null && "HI".equalsIgnoreCase(lang.trim()) ? "HI" : "EN";
    }

    private ReportResponse toDto(MedicalReport r) {
        return new ReportResponse(
                r.getId(), r.getOriginalFilename(), r.getContentType(), r.getFileSizeBytes(),
                r.getOcrEngine(), r.getOcrStatus(), r.getOcrConfidence(), r.getExtractedText(),
                r.getUncertaintyFlags(), r.getSummaryText(),
                readJsonList(r.getTerminologyJson(), new TypeReference<List<TerminologyDto>>() {}),
                readJsonList(r.getPreservedValuesJson(), new TypeReference<List<PreservedValueDto>>() {}),
                readJsonList(r.getQuestionsForDoctorJson(), new TypeReference<List<String>>() {}),
                r.getLanguage(), r.getRetentionExpiresAt(), r.getCreatedAt(),
                ocrService.isTesseractAvailable(), groqService.isConfigured(), REPORT_DISCLAIMER
        );
    }
}
