package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.PricingPlanItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PricingPlanItemRepository extends JpaRepository<PricingPlanItem, Long> {
    List<PricingPlanItem> findByPlanIdOrderByItemTypeAscSortOrderAscIdAsc(Long planId);
    void deleteByPlanId(Long planId);
}
