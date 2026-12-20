package com.healthnavigator.model;

import com.healthnavigator.model.enums.CostItemCategory;
import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "medical_cost_items")
public class MedicalCostItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cost_record_id", nullable = false)
    private MedicalCostRecord costRecord;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private CostItemCategory category;

    @Column(name = "item_name", nullable = false, length = 180)
    private String itemName;

    @Column(name = "min_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal minAmount;

    @Column(name = "avg_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal avgAmount;

    @Column(name = "max_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal maxAmount;

    @Column(length = 255)
    private String notes;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public MedicalCostRecord getCostRecord() { return costRecord; }
    public void setCostRecord(MedicalCostRecord costRecord) { this.costRecord = costRecord; }
    public CostItemCategory getCategory() { return category; }
    public void setCategory(CostItemCategory category) { this.category = category; }
    public String getItemName() { return itemName; }
    public void setItemName(String itemName) { this.itemName = itemName; }
    public BigDecimal getMinAmount() { return minAmount; }
    public void setMinAmount(BigDecimal minAmount) { this.minAmount = minAmount; }
    public BigDecimal getAvgAmount() { return avgAmount; }
    public void setAvgAmount(BigDecimal avgAmount) { this.avgAmount = avgAmount; }
    public BigDecimal getMaxAmount() { return maxAmount; }
    public void setMaxAmount(BigDecimal maxAmount) { this.maxAmount = maxAmount; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
