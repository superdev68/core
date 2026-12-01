package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.PricingFeature;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PricingFeatureRepository extends JpaRepository<PricingFeature, Long> {
    List<PricingFeature> findAllByOrderBySortOrderAscIdAsc();
    List<PricingFeature> findByIsActiveTrueOrderBySortOrderAscIdAsc();
}
