package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.PricingPackage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PricingPackageRepository extends JpaRepository<PricingPackage, Long> {
    List<PricingPackage> findByPricingTableIdOrderBySortOrderAscIdAsc(Long pricingTableId);
    List<PricingPackage> findByPricingTableIdAndIsActiveTrueOrderBySortOrderAscIdAsc(Long pricingTableId);
    boolean existsByPricingTableIdAndSlug(Long pricingTableId, String slug);
    boolean existsByPricingTableIdAndSlugAndIdNot(Long pricingTableId, String slug, Long id);
    long countByPricingTableId(Long pricingTableId);
}
