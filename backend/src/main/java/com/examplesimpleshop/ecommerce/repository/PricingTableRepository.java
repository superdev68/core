package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.PricingTable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PricingTableRepository extends JpaRepository<PricingTable, Long> {
    List<PricingTable> findAllByOrderByIdAsc();
    List<PricingTable> findByIsActiveTrueOrderByIdAsc();
    Optional<PricingTable> findByCode(String code);
    Optional<PricingTable> findByCodeAndIsActiveTrue(String code);
    boolean existsByCode(String code);
    boolean existsByCodeAndIdNot(String code, Long id);
}
