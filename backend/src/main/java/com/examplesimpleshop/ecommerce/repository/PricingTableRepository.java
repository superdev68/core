package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.PricingTable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PricingTableRepository extends JpaRepository<PricingTable, Long> {
    List<PricingTable> findAllByOrderBySortOrderAscIdAsc();
    List<PricingTable> findByStatusOrderBySortOrderAscIdAsc(Integer status);
    List<PricingTable> findByCategoryIdOrderBySortOrderAscIdAsc(Long categoryId);
    List<PricingTable> findByCategorySlugAndStatusOrderBySortOrderAscIdAsc(String categorySlug, Integer status);
    Optional<PricingTable> findBySlug(String slug);
    Optional<PricingTable> findBySlugAndStatus(String slug, Integer status);
    boolean existsBySlug(String slug);
    boolean existsBySlugAndIdNot(String slug, Long id);
    long countByCategoryId(Long categoryId);
}
