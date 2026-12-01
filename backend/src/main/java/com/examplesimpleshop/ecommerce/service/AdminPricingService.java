package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.pricing.*;
import com.examplesimpleshop.ecommerce.entity.*;
import com.examplesimpleshop.ecommerce.repository.*;
import com.examplesimpleshop.ecommerce.util.SlugUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class AdminPricingService {

    private final PricingCategoryRepository categoryRepository;
    private final PricingTableRepository tableRepository;
    private final PricingPackageRepository packageRepository;
    private final PricingFeatureRepository featureRepository;
    private final PricingPackageFeatureRepository packageFeatureRepository;

    public AdminPricingService(
            PricingCategoryRepository categoryRepository,
            PricingTableRepository tableRepository,
            PricingPackageRepository packageRepository,
            PricingFeatureRepository featureRepository,
            PricingPackageFeatureRepository packageFeatureRepository) {
        this.categoryRepository = categoryRepository;
        this.tableRepository = tableRepository;
        this.packageRepository = packageRepository;
        this.featureRepository = featureRepository;
        this.packageFeatureRepository = packageFeatureRepository;
    }

    // ================= CATEGORIES =================

    public List<PricingCategory> getAllCategories() {
        return categoryRepository.findAllByOrderBySortOrderAscIdAsc();
    }

    @Transactional
    public PricingCategory createCategory(PricingCategoryRequest request) {
        String slug = resolveSlug(request.getSlug(), request.getName());
        if (categoryRepository.existsBySlug(slug)) {
            throw new IllegalArgumentException("Slug danh mục đã tồn tại: " + slug);
        }
        PricingCategory category = new PricingCategory();
        category.setName(request.getName().trim());
        category.setSlug(slug);
        category.setDescription(trimToNull(request.getDescription()));
        category.setStatus(request.getStatus() != null ? request.getStatus() : 1);
        category.setSortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0);
        return categoryRepository.save(category);
    }

    @Transactional
    public PricingCategory updateCategory(Long id, PricingCategoryRequest request) {
        PricingCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy danh mục bảng giá #" + id));
        String slug = resolveSlug(request.getSlug(), request.getName());
        if (categoryRepository.existsBySlugAndIdNot(slug, id)) {
            throw new IllegalArgumentException("Slug danh mục đã tồn tại: " + slug);
        }
        category.setName(request.getName().trim());
        category.setSlug(slug);
        category.setDescription(trimToNull(request.getDescription()));
        if (request.getStatus() != null) category.setStatus(request.getStatus());
        if (request.getSortOrder() != null) category.setSortOrder(request.getSortOrder());
        return categoryRepository.save(category);
    }

    @Transactional
    public void deleteCategory(Long id) {
        PricingCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy danh mục bảng giá #" + id));
        if (tableRepository.countByCategoryId(id) > 0) {
            throw new IllegalStateException("Không thể xóa danh mục đang có bảng giá. Vui lòng xóa hoặc chuyển các bảng giá trước.");
        }
        categoryRepository.delete(category);
    }

    // ================= TABLES =================

    public List<PricingTableSummaryResponse> getAllTables(Long categoryId, Integer status, String keyword) {
        List<PricingTable> tables = categoryId != null
                ? tableRepository.findByCategoryIdOrderBySortOrderAscIdAsc(categoryId)
                : tableRepository.findAllByOrderBySortOrderAscIdAsc();

        String normalizedKeyword = keyword != null ? keyword.trim().toLowerCase(Locale.ROOT) : null;

        return tables.stream()
                .filter(t -> status == null || Objects.equals(t.getStatus(), status))
                .filter(t -> normalizedKeyword == null || normalizedKeyword.isEmpty()
                        || (t.getTitle() != null && t.getTitle().toLowerCase(Locale.ROOT).contains(normalizedKeyword))
                        || (t.getSlug() != null && t.getSlug().toLowerCase(Locale.ROOT).contains(normalizedKeyword))
                        || (t.getSubtitle() != null && t.getSubtitle().toLowerCase(Locale.ROOT).contains(normalizedKeyword)))
                .map(this::toTableSummary)
                .collect(Collectors.toList());
    }

    public PricingTableDetailResponse getTableDetail(Long id) {
        PricingTable table = tableRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bảng giá #" + id));

        List<PricingPackage> packages = packageRepository.findByPricingTableIdOrderBySortOrderAscIdAsc(id);
        List<PricingFeature> allFeatures = featureRepository.findAllByOrderBySortOrderAscIdAsc();
        List<PricingPackageFeature> matrixEntities = packageFeatureRepository.findAllByPricingTableId(id);

        return buildTableDetail(table, packages, allFeatures, matrixEntities);
    }

    @Transactional
    public PricingTableSummaryResponse createTable(PricingTableRequest request) {
        PricingCategory category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy danh mục #" + request.getCategoryId()));
        String slug = resolveSlug(request.getSlug(), request.getTitle());
        if (tableRepository.existsBySlug(slug)) {
            throw new IllegalArgumentException("Slug bảng giá đã tồn tại: " + slug);
        }

        PricingTable table = new PricingTable();
        table.setCategory(category);
        table.setTitle(request.getTitle().trim());
        table.setSubtitle(trimToNull(request.getSubtitle()));
        table.setDescription(trimToNull(request.getDescription()));
        table.setSlug(slug);
        table.setStatus(request.getStatus() != null ? request.getStatus() : 1);
        table.setSortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0);

        return toTableSummary(tableRepository.save(table));
    }

    @Transactional
    public PricingTableSummaryResponse updateTable(Long id, PricingTableRequest request) {
        PricingTable table = tableRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bảng giá #" + id));
        PricingCategory category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy danh mục #" + request.getCategoryId()));
        String slug = resolveSlug(request.getSlug(), request.getTitle());
        if (tableRepository.existsBySlugAndIdNot(slug, id)) {
            throw new IllegalArgumentException("Slug bảng giá đã tồn tại: " + slug);
        }

        table.setCategory(category);
        table.setTitle(request.getTitle().trim());
        table.setSubtitle(trimToNull(request.getSubtitle()));
        table.setDescription(trimToNull(request.getDescription()));
        table.setSlug(slug);
        if (request.getStatus() != null) table.setStatus(request.getStatus());
        if (request.getSortOrder() != null) table.setSortOrder(request.getSortOrder());

        return toTableSummary(tableRepository.save(table));
    }

    @Transactional
    public void deleteTable(Long id) {
        PricingTable table = tableRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bảng giá #" + id));
        tableRepository.delete(table);
    }

    // ================= PACKAGES =================

    public List<PricingPackageResponse> getPackagesByTable(Long tableId) {
        return packageRepository.findByPricingTableIdOrderBySortOrderAscIdAsc(tableId)
                .stream()
                .map(this::toPackageResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public PricingPackageResponse createPackage(PricingPackageRequest request) {
        PricingTable table = tableRepository.findById(request.getPricingTableId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bảng giá #" + request.getPricingTableId()));
        String slug = resolveSlug(request.getSlug(), request.getName());
        if (packageRepository.existsByPricingTableIdAndSlug(table.getId(), slug)) {
            throw new IllegalArgumentException("Slug gói đã tồn tại trong bảng giá này: " + slug);
        }

        PricingPackage pkg = new PricingPackage();
        pkg.setPricingTable(table);
        applyPackageFields(pkg, request, slug);
        return toPackageResponse(packageRepository.save(pkg));
    }

    @Transactional
    public PricingPackageResponse updatePackage(Long id, PricingPackageRequest request) {
        PricingPackage pkg = packageRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy gói dịch vụ #" + id));
        Long tableId = request.getPricingTableId() != null ? request.getPricingTableId() : pkg.getPricingTable().getId();
        if (!Objects.equals(tableId, pkg.getPricingTable().getId())) {
            PricingTable newTable = tableRepository.findById(tableId)
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bảng giá #" + tableId));
            pkg.setPricingTable(newTable);
        }
        String slug = resolveSlug(request.getSlug(), request.getName());
        if (packageRepository.existsByPricingTableIdAndSlugAndIdNot(tableId, slug, id)) {
            throw new IllegalArgumentException("Slug gói đã tồn tại trong bảng giá này: " + slug);
        }

        applyPackageFields(pkg, request, slug);
        return toPackageResponse(packageRepository.save(pkg));
    }

    @Transactional
    public void deletePackage(Long id) {
        PricingPackage pkg = packageRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy gói dịch vụ #" + id));
        packageRepository.delete(pkg);
    }

    // ================= FEATURES =================

    public List<PricingFeature> getAllFeatures(String groupName, String keyword) {
        String normalizedGroup = groupName != null ? groupName.trim().toLowerCase(Locale.ROOT) : null;
        String normalizedKeyword = keyword != null ? keyword.trim().toLowerCase(Locale.ROOT) : null;

        return featureRepository.findAllByOrderBySortOrderAscIdAsc().stream()
                .filter(f -> normalizedGroup == null || normalizedGroup.isEmpty()
                        || (f.getGroupName() != null && f.getGroupName().toLowerCase(Locale.ROOT).equals(normalizedGroup)))
                .filter(f -> normalizedKeyword == null || normalizedKeyword.isEmpty()
                        || (f.getName() != null && f.getName().toLowerCase(Locale.ROOT).contains(normalizedKeyword))
                        || (f.getDescription() != null && f.getDescription().toLowerCase(Locale.ROOT).contains(normalizedKeyword))
                        || (f.getGroupName() != null && f.getGroupName().toLowerCase(Locale.ROOT).contains(normalizedKeyword)))
                .collect(Collectors.toList());
    }

    @Transactional
    public PricingFeature createFeature(PricingFeatureRequest request) {
        PricingFeature feature = new PricingFeature();
        feature.setName(request.getName().trim());
        feature.setDescription(trimToNull(request.getDescription()));
        feature.setGroupName(trimToNull(request.getGroupName()));
        feature.setValueType(request.getValueType() != null ? request.getValueType() : FeatureValueType.TEXT);
        feature.setSortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0);
        feature.setIsActive(request.getIsActive() != null ? request.getIsActive() : true);
        return featureRepository.save(feature);
    }

    @Transactional
    public PricingFeature updateFeature(Long id, PricingFeatureRequest request) {
        PricingFeature feature = featureRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tính năng #" + id));
        feature.setName(request.getName().trim());
        feature.setDescription(trimToNull(request.getDescription()));
        feature.setGroupName(trimToNull(request.getGroupName()));
        if (request.getValueType() != null) feature.setValueType(request.getValueType());
        if (request.getSortOrder() != null) feature.setSortOrder(request.getSortOrder());
        if (request.getIsActive() != null) feature.setIsActive(request.getIsActive());
        return featureRepository.save(feature);
    }

    @Transactional
    public void deleteFeature(Long id) {
        PricingFeature feature = featureRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tính năng #" + id));
        featureRepository.delete(feature);
    }

    // ================= MATRIX (PACKAGE FEATURES) =================

    @Transactional
    public PricingTableDetailResponse saveTableMatrix(Long tableId, PricingMatrixSaveRequest request) {
        if (!tableRepository.existsById(tableId)) {
            throw new IllegalArgumentException("Không tìm thấy bảng giá #" + tableId);
        }

        Map<Long, PricingPackage> packageMap = packageRepository.findByPricingTableIdOrderBySortOrderAscIdAsc(tableId)
                .stream()
                .collect(Collectors.toMap(PricingPackage::getId, p -> p));

        Map<Long, PricingFeature> featureMap = featureRepository.findAll()
                .stream()
                .collect(Collectors.toMap(PricingFeature::getId, f -> f));

        if (request.getCells() != null) {
            for (PricingMatrixSaveRequest.MatrixCellItem cell : request.getCells()) {
                PricingPackage pkg = packageMap.get(cell.getPackageId());
                if (pkg == null) {
                    throw new IllegalArgumentException("Gói #" + cell.getPackageId() + " không thuộc bảng giá #" + tableId);
                }
                PricingFeature feature = featureMap.get(cell.getFeatureId());
                if (feature == null) {
                    throw new IllegalArgumentException("Không tìm thấy tính năng #" + cell.getFeatureId());
                }

                Optional<PricingPackageFeature> existingOpt =
                        packageFeatureRepository.findByPricingPackageIdAndFeatureId(pkg.getId(), feature.getId());

                if (Boolean.TRUE.equals(cell.getRemove())) {
                    existingOpt.ifPresent(packageFeatureRepository::delete);
                    continue;
                }

                PricingPackageFeature entity = existingOpt.orElseGet(PricingPackageFeature::new);
                entity.setPricingPackage(pkg);
                entity.setFeature(feature);
                entity.setValueText(trimToNull(cell.getValueText()));
                entity.setValueNumber(cell.getValueNumber());
                entity.setIsIncluded(cell.getIsIncluded() != null ? cell.getIsIncluded() : false);
                entity.setSortOrder(cell.getSortOrder() != null ? cell.getSortOrder() : feature.getSortOrder());
                packageFeatureRepository.save(entity);
            }
        }

        return getTableDetail(tableId);
    }

    // ================= HELPERS =================

    private void applyPackageFields(PricingPackage pkg, PricingPackageRequest request, String slug) {
        pkg.setName(request.getName().trim());
        pkg.setSlug(slug);
        pkg.setShortDescription(trimToNull(request.getShortDescription()));
        pkg.setDescription(trimToNull(request.getDescription()));
        pkg.setPriceType(request.getPriceType() != null ? request.getPriceType() : PriceType.fixed);
        pkg.setPriceMin(request.getPriceMin());
        pkg.setPriceMax(request.getPriceMax());
        pkg.setPriceLabel(trimToNull(request.getPriceLabel()));
        pkg.setCurrency(request.getCurrency() != null && !request.getCurrency().isBlank()
                ? request.getCurrency().trim().toUpperCase(Locale.ROOT)
                : "VND");
        pkg.setDuration(trimToNull(request.getDuration()));
        pkg.setButtonText(request.getButtonText() != null && !request.getButtonText().isBlank()
                ? request.getButtonText().trim()
                : "Liên hệ");
        pkg.setButtonUrl(trimToNull(request.getButtonUrl()));
        pkg.setIsFeatured(request.getIsFeatured() != null ? request.getIsFeatured() : false);
        pkg.setIsActive(request.getIsActive() != null ? request.getIsActive() : true);
        pkg.setSortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0);
    }

    public PricingTableSummaryResponse toTableSummary(PricingTable table) {
        return PricingTableSummaryResponse.builder()
                .id(table.getId())
                .categoryId(table.getCategory().getId())
                .categoryName(table.getCategory().getName())
                .categorySlug(table.getCategory().getSlug())
                .title(table.getTitle())
                .subtitle(table.getSubtitle())
                .description(table.getDescription())
                .slug(table.getSlug())
                .status(table.getStatus())
                .sortOrder(table.getSortOrder())
                .packageCount(packageRepository.countByPricingTableId(table.getId()))
                .createdAt(table.getCreatedAt())
                .updatedAt(table.getUpdatedAt())
                .build();
    }

    public PricingPackageResponse toPackageResponse(PricingPackage pkg) {
        return PricingPackageResponse.builder()
                .id(pkg.getId())
                .pricingTableId(pkg.getPricingTable().getId())
                .name(pkg.getName())
                .slug(pkg.getSlug())
                .shortDescription(pkg.getShortDescription())
                .description(pkg.getDescription())
                .priceType(pkg.getPriceType())
                .priceMin(pkg.getPriceMin())
                .priceMax(pkg.getPriceMax())
                .priceLabel(pkg.getPriceLabel())
                .currency(pkg.getCurrency())
                .duration(pkg.getDuration())
                .buttonText(pkg.getButtonText())
                .buttonUrl(pkg.getButtonUrl())
                .isFeatured(pkg.getIsFeatured())
                .isActive(pkg.getIsActive())
                .sortOrder(pkg.getSortOrder())
                .createdAt(pkg.getCreatedAt())
                .updatedAt(pkg.getUpdatedAt())
                .build();
    }

    public PricingTableDetailResponse buildTableDetail(
            PricingTable table,
            List<PricingPackage> packages,
            List<PricingFeature> features,
            List<PricingPackageFeature> matrixEntities) {

        Map<String, List<PricingTableDetailResponse.FeatureItemResponse>> grouped = new LinkedHashMap<>();
        for (PricingFeature f : features) {
            String groupKey = (f.getGroupName() == null || f.getGroupName().isBlank()) ? "Tính năng chung" : f.getGroupName().trim();
            grouped.computeIfAbsent(groupKey, k -> new ArrayList<>())
                    .add(PricingTableDetailResponse.FeatureItemResponse.builder()
                            .id(f.getId())
                            .name(f.getName())
                            .description(f.getDescription())
                            .groupName(f.getGroupName())
                            .valueType(f.getValueType())
                            .sortOrder(f.getSortOrder())
                            .isActive(f.getIsActive())
                            .build());
        }

        List<PricingTableDetailResponse.FeatureGroupResponse> featureGroups = grouped.entrySet().stream()
                .map(entry -> PricingTableDetailResponse.FeatureGroupResponse.builder()
                        .groupName(entry.getKey())
                        .features(entry.getValue())
                        .build())
                .collect(Collectors.toList());

        Set<Long> packageIds = packages.stream().map(PricingPackage::getId).collect(Collectors.toSet());
        Set<Long> featureIds = features.stream().map(PricingFeature::getId).collect(Collectors.toSet());

        List<PricingTableDetailResponse.MatrixCellResponse> matrix = matrixEntities.stream()
                .filter(m -> packageIds.contains(m.getPricingPackage().getId()) && featureIds.contains(m.getFeature().getId()))
                .map(m -> PricingTableDetailResponse.MatrixCellResponse.builder()
                        .id(m.getId())
                        .packageId(m.getPricingPackage().getId())
                        .featureId(m.getFeature().getId())
                        .valueText(m.getValueText())
                        .valueNumber(m.getValueNumber())
                        .isIncluded(m.getIsIncluded())
                        .sortOrder(m.getSortOrder())
                        .build())
                .collect(Collectors.toList());

        return PricingTableDetailResponse.builder()
                .id(table.getId())
                .categoryId(table.getCategory().getId())
                .categoryName(table.getCategory().getName())
                .categorySlug(table.getCategory().getSlug())
                .title(table.getTitle())
                .subtitle(table.getSubtitle())
                .description(table.getDescription())
                .slug(table.getSlug())
                .status(table.getStatus())
                .sortOrder(table.getSortOrder())
                .createdAt(table.getCreatedAt())
                .updatedAt(table.getUpdatedAt())
                .packages(packages.stream().map(this::toPackageResponse).collect(Collectors.toList()))
                .featureGroups(featureGroups)
                .matrix(matrix)
                .build();
    }

    private String resolveSlug(String requestedSlug, String fallbackSource) {
        String raw = (requestedSlug != null && !requestedSlug.isBlank()) ? requestedSlug : fallbackSource;
        String slug = SlugUtils.toSlug(raw);
        if (slug.isBlank()) {
            throw new IllegalArgumentException("Không thể tạo slug hợp lệ từ dữ liệu đã nhập.");
        }
        return slug;
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
