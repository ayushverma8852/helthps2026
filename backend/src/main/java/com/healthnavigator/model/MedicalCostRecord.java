package com.healthnavigator.model;

import com.healthnavigator.model.enums.HospitalType;
import com.healthnavigator.model.enums.VerificationStatus;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "medical_cost_records")
public class MedicalCostRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "treatment_id", nullable = false)
    private Treatment treatment;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "hospital_id")
    private Hospital hospital;

    @Column(nullable = false, length = 80)
    private String city = "Bhopal";

    @Enumerated(EnumType.STRING)
    @Column(name = "hospital_category", nullable = false, length = 40)
    private HospitalType hospitalCategory;

    @Column(name = "min_cost", nullable = false, precision = 12, scale = 2)
    private BigDecimal minCost;

    @Column(name = "avg_cost", nullable = false, precision = 12, scale = 2)
    private BigDecimal avgCost;

    @Column(name = "max_cost", nullable = false, precision = 12, scale = 2)
    private BigDecimal maxCost;

    @Column(nullable = false, length = 10)
    private String currency = "INR";

    @Column(name = "cost_notes", columnDefinition = "TEXT")
    private String costNotes;

    @Enumerated(EnumType.STRING)
    @Column(name = "verification_status", nullable = false, length = 30)
    private VerificationStatus verificationStatus = VerificationStatus.SAMPLE_DEMO;

    @Column(name = "data_source", nullable = false, length = 240)
    private String dataSource;

    @Column(name = "last_updated_date", nullable = false)
    private LocalDate lastUpdatedDate;

    @OneToMany(mappedBy = "costRecord", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<MedicalCostItem> items = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
        if (this.lastUpdatedDate == null) {
            this.lastUpdatedDate = LocalDate.now();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Treatment getTreatment() { return treatment; }
    public void setTreatment(Treatment treatment) { this.treatment = treatment; }
    public Hospital getHospital() { return hospital; }
    public void setHospital(Hospital hospital) { this.hospital = hospital; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public HospitalType getHospitalCategory() { return hospitalCategory; }
    public void setHospitalCategory(HospitalType hospitalCategory) { this.hospitalCategory = hospitalCategory; }
    public BigDecimal getMinCost() { return minCost; }
    public void setMinCost(BigDecimal minCost) { this.minCost = minCost; }
    public BigDecimal getAvgCost() { return avgCost; }
    public void setAvgCost(BigDecimal avgCost) { this.avgCost = avgCost; }
    public BigDecimal getMaxCost() { return maxCost; }
    public void setMaxCost(BigDecimal maxCost) { this.maxCost = maxCost; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public String getCostNotes() { return costNotes; }
    public void setCostNotes(String costNotes) { this.costNotes = costNotes; }
    public VerificationStatus getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(VerificationStatus verificationStatus) { this.verificationStatus = verificationStatus; }
    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }
    public LocalDate getLastUpdatedDate() { return lastUpdatedDate; }
    public void setLastUpdatedDate(LocalDate lastUpdatedDate) { this.lastUpdatedDate = lastUpdatedDate; }
    public List<MedicalCostItem> getItems() { return items; }
    public void setItems(List<MedicalCostItem> items) { this.items = items; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
