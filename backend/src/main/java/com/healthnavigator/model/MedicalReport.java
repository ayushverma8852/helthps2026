package com.healthnavigator.model;

import com.healthnavigator.model.enums.OcrStatus;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "medical_reports")
public class MedicalReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "original_filename", nullable = false, length = 255)
    private String originalFilename;

    @Column(name = "stored_filename", nullable = false, unique = true, length = 255)
    private String storedFilename;

    @Column(name = "content_type", nullable = false, length = 100)
    private String contentType;

    @Column(name = "file_size_bytes", nullable = false)
    private long fileSizeBytes;

    @Column(name = "ocr_engine", length = 60)
    private String ocrEngine;

    @Enumerated(EnumType.STRING)
    @Column(name = "ocr_status", nullable = false, length = 40)
    private OcrStatus ocrStatus = OcrStatus.PENDING;

    @Column(name = "ocr_confidence")
    private Double ocrConfidence;

    @Column(name = "extracted_text", columnDefinition = "LONGTEXT")
    private String extractedText;

    @Column(name = "uncertainty_flags", columnDefinition = "TEXT")
    private String uncertaintyFlags;

    @Column(name = "summary_text", columnDefinition = "LONGTEXT")
    private String summaryText;

    @Column(name = "terminology_json", columnDefinition = "LONGTEXT")
    private String terminologyJson;

    @Column(name = "preserved_values_json", columnDefinition = "LONGTEXT")
    private String preservedValuesJson;

    @Column(name = "questions_for_doctor_json", columnDefinition = "LONGTEXT")
    private String questionsForDoctorJson;

    @Column(nullable = false, length = 10)
    private String language = "EN";

    @Column(name = "retention_expires_at", nullable = false)
    private LocalDateTime retentionExpiresAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public String getOriginalFilename() { return originalFilename; }
    public void setOriginalFilename(String originalFilename) { this.originalFilename = originalFilename; }
    public String getStoredFilename() { return storedFilename; }
    public void setStoredFilename(String storedFilename) { this.storedFilename = storedFilename; }
    public String getContentType() { return contentType; }
    public void setContentType(String contentType) { this.contentType = contentType; }
    public long getFileSizeBytes() { return fileSizeBytes; }
    public void setFileSizeBytes(long fileSizeBytes) { this.fileSizeBytes = fileSizeBytes; }
    public String getOcrEngine() { return ocrEngine; }
    public void setOcrEngine(String ocrEngine) { this.ocrEngine = ocrEngine; }
    public OcrStatus getOcrStatus() { return ocrStatus; }
    public void setOcrStatus(OcrStatus ocrStatus) { this.ocrStatus = ocrStatus; }
    public Double getOcrConfidence() { return ocrConfidence; }
    public void setOcrConfidence(Double ocrConfidence) { this.ocrConfidence = ocrConfidence; }
    public String getExtractedText() { return extractedText; }
    public void setExtractedText(String extractedText) { this.extractedText = extractedText; }
    public String getUncertaintyFlags() { return uncertaintyFlags; }
    public void setUncertaintyFlags(String uncertaintyFlags) { this.uncertaintyFlags = uncertaintyFlags; }
    public String getSummaryText() { return summaryText; }
    public void setSummaryText(String summaryText) { this.summaryText = summaryText; }
    public String getTerminologyJson() { return terminologyJson; }
    public void setTerminologyJson(String terminologyJson) { this.terminologyJson = terminologyJson; }
    public String getPreservedValuesJson() { return preservedValuesJson; }
    public void setPreservedValuesJson(String preservedValuesJson) { this.preservedValuesJson = preservedValuesJson; }
    public String getQuestionsForDoctorJson() { return questionsForDoctorJson; }
    public void setQuestionsForDoctorJson(String questionsForDoctorJson) { this.questionsForDoctorJson = questionsForDoctorJson; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public LocalDateTime getRetentionExpiresAt() { return retentionExpiresAt; }
    public void setRetentionExpiresAt(LocalDateTime retentionExpiresAt) { this.retentionExpiresAt = retentionExpiresAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
