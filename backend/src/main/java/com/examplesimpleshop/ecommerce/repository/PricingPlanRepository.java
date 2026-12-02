package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.PricingPlan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PricingPlanRepository extends JpaRepository<PricingPlan, Long> {
    List<PricingPlan> findByPricingTableIdOrderBySortOrderAscIdAsc(Long pricingTableId);
    List<PricingPlan> findByPricingTableIdAndIsActiveTrueOrderBySortOrderAscIdAsc(Long pricingTableId);
    boolean existsByPricingTableIdAndCode(Long pricingTableId, String code);
    boolean existsByPricingTableIdAndCodeAndIdNot(Long pricingTableId, String code, Long id);
    long countByPricingTableId(Long pricingTableId);
}
