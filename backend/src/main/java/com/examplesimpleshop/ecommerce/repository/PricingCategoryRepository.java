package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.PricingCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PricingCategoryRepository extends JpaRepository<PricingCategory, Long> {
    List<PricingCategory> findAllByOrderBySortOrderAscIdAsc();
    List<PricingCategory> findByStatusOrderBySortOrderAscIdAsc(Integer status);
    Optional<PricingCategory> findBySlug(String slug);
    boolean existsBySlug(String slug);
    boolean existsBySlugAndIdNot(String slug, Long id);
}
