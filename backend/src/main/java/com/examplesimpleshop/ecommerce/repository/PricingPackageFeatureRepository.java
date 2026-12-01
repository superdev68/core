package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.PricingPackageFeature;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PricingPackageFeatureRepository extends JpaRepository<PricingPackageFeature, Long> {
    List<PricingPackageFeature> findByPricingPackageIdOrderBySortOrderAscIdAsc(Long packageId);

    @Query("SELECT ppf FROM PricingPackageFeature ppf " +
           "JOIN FETCH ppf.feature f " +
           "WHERE ppf.pricingPackage.pricingTable.id = :tableId " +
           "ORDER BY f.sortOrder ASC, f.id ASC")
    List<PricingPackageFeature> findAllByPricingTableId(@Param("tableId") Long tableId);

    Optional<PricingPackageFeature> findByPricingPackageIdAndFeatureId(Long packageId, Long featureId);

    void deleteByPricingPackageId(Long packageId);
    void deleteByFeatureId(Long featureId);
}
