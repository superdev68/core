package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.pricing.PricingTableDetailResponse;
import com.examplesimpleshop.ecommerce.dto.pricing.PricingTableSummaryResponse;
import com.examplesimpleshop.ecommerce.entity.PricingCategory;
import com.examplesimpleshop.ecommerce.entity.PricingFeature;
import com.examplesimpleshop.ecommerce.entity.PricingPackage;
import com.examplesimpleshop.ecommerce.entity.PricingPackageFeature;
import com.examplesimpleshop.ecommerce.entity.PricingTable;
import com.examplesimpleshop.ecommerce.repository.PricingCategoryRepository;
import com.examplesimpleshop.ecommerce.repository.PricingFeatureRepository;
import com.examplesimpleshop.ecommerce.repository.PricingPackageFeatureRepository;
import com.examplesimpleshop.ecommerce.repository.PricingPackageRepository;
import com.examplesimpleshop.ecommerce.repository.PricingTableRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class PricingService {

    private final PricingCategoryRepository categoryRepository;
    private final PricingTableRepository tableRepository;
    private final PricingPackageRepository packageRepository;
    private final PricingFeatureRepository featureRepository;
    private final PricingPackageFeatureRepository packageFeatureRepository;
    private final AdminPricingService adminPricingService;

    public PricingService(
            PricingCategoryRepository categoryRepository,
            PricingTableRepository tableRepository,
            PricingPackageRepository packageRepository,
            PricingFeatureRepository featureRepository,
            PricingPackageFeatureRepository packageFeatureRepository,
            AdminPricingService adminPricingService) {
        this.categoryRepository = categoryRepository;
        this.tableRepository = tableRepository;
        this.packageRepository = packageRepository;
        this.featureRepository = featureRepository;
        this.packageFeatureRepository = packageFeatureRepository;
        this.adminPricingService = adminPricingService;
    }

    public List<PricingCategory> getActiveCategories() {
        return categoryRepository.findByStatusOrderBySortOrderAscIdAsc(1);
    }

    public List<PricingTableSummaryResponse> getActiveTables(String categorySlug) {
        List<PricingTable> tables;
        if (categorySlug != null && !categorySlug.isBlank()) {
            tables = tableRepository.findByCategorySlugAndStatusOrderBySortOrderAscIdAsc(categorySlug.trim(), 1);
        } else {
            tables = tableRepository.findByStatusOrderBySortOrderAscIdAsc(1).stream()
                    .filter(t -> t.getCategory() != null && Integer.valueOf(1).equals(t.getCategory().getStatus()))
                    .collect(Collectors.toList());
        }
        return tables.stream()
                .map(adminPricingService::toTableSummary)
                .collect(Collectors.toList());
    }

    public PricingTableDetailResponse getActiveTableBySlug(String slug) {
        PricingTable table = tableRepository.findBySlugAndStatus(slug, 1)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bảng giá: " + slug));

        List<PricingPackage> activePackages =
                packageRepository.findByPricingTableIdAndIsActiveTrueOrderBySortOrderAscIdAsc(table.getId());

        List<PricingPackageFeature> matrixEntities = packageFeatureRepository.findAllByPricingTableId(table.getId());

        Set<Long> activePackageIds = activePackages.stream()
                .map(PricingPackage::getId)
                .collect(Collectors.toSet());

        Set<Long> referencedFeatureIds = matrixEntities.stream()
                .filter(m -> activePackageIds.contains(m.getPricingPackage().getId()))
                .map(m -> m.getFeature().getId())
                .collect(Collectors.toSet());

        List<PricingFeature> activeFeatures = featureRepository.findByIsActiveTrueOrderBySortOrderAscIdAsc().stream()
                .filter(f -> referencedFeatureIds.contains(f.getId()))
                .collect(Collectors.toList());

        return adminPricingService.buildTableDetail(table, activePackages, activeFeatures, matrixEntities);
    }
}
