package com.healthnavigator.repository;

import com.healthnavigator.model.MedicalCostItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MedicalCostItemRepository extends JpaRepository<MedicalCostItem, Long> {
}
