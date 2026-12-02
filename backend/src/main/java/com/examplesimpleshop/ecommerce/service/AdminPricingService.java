package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.pricing.*;
import com.examplesimpleshop.ecommerce.entity.*;
import com.examplesimpleshop.ecommerce.repository.*;
import com.examplesimpleshop.ecommerce.util.SlugUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class AdminPricingService {

    private final PricingTableRepository tableRepository;
    private final PricingPlanRepository planRepository;
    private final PricingPlanItemRepository itemRepository;

    public AdminPricingService(
            PricingTableRepository tableRepository,
            PricingPlanRepository planRepository,
            PricingPlanItemRepository itemRepository) {
        this.tableRepository = tableRepository;
        this.planRepository = planRepository;
        this.itemRepository = itemRepository;
    }

    // ================= TABLES =================

    public List<PricingTableResponse> getAllTables(String keyword, Boolean isActive) {
        String q = keyword != null ? keyword.trim().toLowerCase(Locale.ROOT) : null;
        return tableRepository.findAllByOrderByIdAsc().stream()
                .filter(t -> isActive == null || Objects.equals(t.getIsActive(), isActive))
                .filter(t -> q == null || q.isEmpty()
                        || (t.getName() != null && t.getName().toLowerCase(Locale.ROOT).contains(q))
                        || (t.getCode() != null && t.getCode().toLowerCase(Locale.ROOT).contains(q))
                        || (t.getHeading() != null && t.getHeading().toLowerCase(Locale.ROOT).contains(q)))
                .map(t -> toTableResponse(t, false))
                .collect(Collectors.toList());
    }

    public PricingTableResponse getTableDetail(Long id) {
        PricingTable table = tableRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bảng giá #" + id));
        return toTableResponse(table, true);
    }

    @Transactional
    public PricingTableResponse createTable(PricingTableRequest request) {
        String code = resolveCode(request.getCode(), request.getName());
        if (tableRepository.existsByCode(code)) {
            throw new IllegalArgumentException("Mã bảng giá (code) đã tồn tại: " + code);
        }

        PricingTable table = new PricingTable();
        table.setCode(code);
        table.setName(request.getName().trim());
        table.setHeading(trimToNull(request.getHeading()));
        table.setDescription(trimToNull(request.getDescription()));
        table.setIsActive(request.getIsActive() != null ? request.getIsActive() : true);

        return toTableResponse(tableRepository.save(table), false);
    }

    @Transactional
    public PricingTableResponse updateTable(Long id, PricingTableRequest request) {
        PricingTable table = tableRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bảng giá #" + id));
        String code = resolveCode(request.getCode(), request.getName());
        if (tableRepository.existsByCodeAndIdNot(code, id)) {
            throw new IllegalArgumentException("Mã bảng giá (code) đã tồn tại: " + code);
        }

        table.setCode(code);
        table.setName(request.getName().trim());
        table.setHeading(trimToNull(request.getHeading()));
        table.setDescription(trimToNull(request.getDescription()));
        if (request.getIsActive() != null) {
            table.setIsActive(request.getIsActive());
        }

        return toTableResponse(tableRepository.save(table), false);
    }

    @Transactional
    public void deleteTable(Long id) {
        PricingTable table = tableRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bảng giá #" + id));
        tableRepository.delete(table);
    }

    // ================= PLANS =================

    public List<PricingPlanResponse> getPlansByTable(Long tableId) {
        return planRepository.findByPricingTableIdOrderBySortOrderAscIdAsc(tableId).stream()
                .map(this::toPlanResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public PricingPlanResponse createPlan(PricingPlanRequest request) {
        PricingTable table = tableRepository.findById(request.getPricingTableId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bảng giá #" + request.getPricingTableId()));

        String code = resolveCode(request.getCode(), request.getName());
        if (planRepository.existsByPricingTableIdAndCode(table.getId(), code)) {
            throw new IllegalArgumentException("Mã gói (code) đã tồn tại trong bảng giá này: " + code);
        }

        validatePriceRule(request);

        PricingPlan plan = new PricingPlan();
        plan.setPricingTable(table);
        applyPlanFields(plan, request, code);
        PricingPlan saved = planRepository.save(plan);
        replaceItems(saved, request.getItems());

        return toPlanResponse(saved);
    }

    @Transactional
    public PricingPlanResponse updatePlan(Long id, PricingPlanRequest request) {
        PricingPlan plan = planRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy gói dịch vụ #" + id));

        Long targetTableId = request.getPricingTableId() != null
                ? request.getPricingTableId()
                : plan.getPricingTable().getId();

        if (!Objects.equals(targetTableId, plan.getPricingTable().getId())) {
            PricingTable newTable = tableRepository.findById(targetTableId)
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy bảng giá #" + targetTableId));
            plan.setPricingTable(newTable);
        }

        String code = resolveCode(request.getCode(), request.getName());
        if (planRepository.existsByPricingTableIdAndCodeAndIdNot(targetTableId, code, id)) {
            throw new IllegalArgumentException("Mã gói (code) đã tồn tại trong bảng giá này: " + code);
        }

        validatePriceRule(request);

        applyPlanFields(plan, request, code);
        PricingPlan saved = planRepository.save(plan);
        if (request.getItems() != null) {
            replaceItems(saved, request.getItems());
        }

        return toPlanResponse(saved);
    }

    @Transactional
    public void deletePlan(Long id) {
        PricingPlan plan = planRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy gói dịch vụ #" + id));
        planRepository.delete(plan);
    }

    // ================= HELPERS =================

    private void validatePriceRule(PricingPlanRequest req) {
        PriceType type = req.getPriceType() != null ? req.getPriceType() : PriceType.from;
        Long min = req.getPriceMin();
        Long max = req.getPriceMax();

        if (min != null && min < 0) {
            throw new IllegalArgumentException("Giá tối thiểu không được nhỏ hơn 0.");
        }
        if (max != null && max < 0) {
            throw new IllegalArgumentException("Giá tối đa không được nhỏ hơn 0.");
        }

        if (type == PriceType.from || type == PriceType.fixed) {
            if (min == null) {
                throw new IllegalArgumentException("Vui lòng nhập giá (price_min) khi kiểu giá là '" + type + "'.");
            }
        } else if (type == PriceType.range) {
            if (min == null || max == null) {
                throw new IllegalArgumentException("Kiểu giá khoảng (range) yêu cầu nhập cả giá tối thiểu và giá tối đa.");
            }
            if (max < min) {
                throw new IllegalArgumentException("Giá tối đa (price_max) phải lớn hơn hoặc bằng giá tối thiểu (price_min).");
            }
        }
    }

    private void applyPlanFields(PricingPlan plan, PricingPlanRequest req, String code) {
        PriceType type = req.getPriceType() != null ? req.getPriceType() : PriceType.from;

        plan.setCode(code);
        plan.setName(req.getName().trim());
        plan.setTagline(trimToNull(req.getTagline()));
        plan.setDescription(trimToNull(req.getDescription()));
        plan.setBadgeText(trimToNull(req.getBadgeText()));
        plan.setIsFeatured(req.getIsFeatured() != null ? req.getIsFeatured() : false);
        plan.setPriceType(type);
        plan.setPriceMin(type == PriceType.contact ? null : req.getPriceMin());
        plan.setPriceMax(type == PriceType.range ? req.getPriceMax() : null);

        String currency = req.getCurrency() != null && !req.getCurrency().isBlank()
                ? req.getCurrency().trim().toUpperCase(Locale.ROOT)
                : "VND";
        plan.setCurrency(currency.length() > 3 ? currency.substring(0, 3) : currency);

        plan.setPriceLabel(trimToNull(req.getPriceLabel()));
        plan.setDeliveryText(trimToNull(req.getDeliveryText()));
        plan.setCtaLabel(trimToNull(req.getCtaLabel()));
        plan.setCtaUrl(trimToNull(req.getCtaUrl()));
        plan.setSortOrder(req.getSortOrder() != null ? req.getSortOrder() : 0);
        plan.setIsActive(req.getIsActive() != null ? req.getIsActive() : true);
    }

    private void replaceItems(PricingPlan plan, List<PricingPlanRequest.PlanItemInput> inputs) {
        itemRepository.deleteByPlanId(plan.getId());
        if (inputs == null || inputs.isEmpty()) {
            return;
        }
        int featureOrder = 1;
        int bonusOrder = 1;
        for (PricingPlanRequest.PlanItemInput input : inputs) {
            if (input == null || input.getContent() == null || input.getContent().isBlank()) {
                continue;
            }
            PricingPlanItemType itemType = input.getItemType() != null
                    ? input.getItemType()
                    : PricingPlanItemType.feature;

            PricingPlanItem entity = new PricingPlanItem();
            entity.setPlan(plan);
            entity.setItemType(itemType);
            entity.setContent(input.getContent().trim());
            if (input.getSortOrder() != null) {
                entity.setSortOrder(input.getSortOrder());
            } else {
                entity.setSortOrder(itemType == PricingPlanItemType.bonus ? bonusOrder++ : featureOrder++);
            }
            itemRepository.save(entity);
        }
    }

    public PricingTableResponse toTableResponse(PricingTable table, boolean includePlans) {
        List<PricingPlanResponse> plans = includePlans
                ? planRepository.findByPricingTableIdOrderBySortOrderAscIdAsc(table.getId()).stream()
                        .map(this::toPlanResponse)
                        .collect(Collectors.toList())
                : null;

        return PricingTableResponse.builder()
                .id(table.getId())
                .code(table.getCode())
                .name(table.getName())
                .heading(table.getHeading())
                .description(table.getDescription())
                .isActive(table.getIsActive())
                .planCount(plans != null ? plans.size() : planRepository.countByPricingTableId(table.getId()))
                .plans(plans)
                .createdAt(table.getCreatedAt())
                .updatedAt(table.getUpdatedAt())
                .build();
    }

    public PricingTableResponse toPublicTableResponse(PricingTable table) {
        List<PricingPlanResponse> activePlans = planRepository
                .findByPricingTableIdAndIsActiveTrueOrderBySortOrderAscIdAsc(table.getId())
                .stream()
                .map(this::toPlanResponse)
                .collect(Collectors.toList());

        return PricingTableResponse.builder()
                .id(table.getId())
                .code(table.getCode())
                .name(table.getName())
                .heading(table.getHeading())
                .description(table.getDescription())
                .isActive(table.getIsActive())
                .planCount(activePlans.size())
                .plans(activePlans)
                .createdAt(table.getCreatedAt())
                .updatedAt(table.getUpdatedAt())
                .build();
    }

    public PricingPlanResponse toPlanResponse(PricingPlan plan) {
        List<PricingPlanResponse.PlanItemResponse> items = itemRepository
                .findByPlanIdOrderByItemTypeAscSortOrderAscIdAsc(plan.getId())
                .stream()
                .map(i -> PricingPlanResponse.PlanItemResponse.builder()
                        .id(i.getId())
                        .itemType(i.getItemType())
                        .content(i.getContent())
                        .sortOrder(i.getSortOrder())
                        .build())
                .collect(Collectors.toList());

        return PricingPlanResponse.builder()
                .id(plan.getId())
                .pricingTableId(plan.getPricingTable().getId())
                .code(plan.getCode())
                .name(plan.getName())
                .tagline(plan.getTagline())
                .description(plan.getDescription())
                .badgeText(plan.getBadgeText())
                .isFeatured(plan.getIsFeatured())
                .priceType(plan.getPriceType())
                .priceMin(plan.getPriceMin())
                .priceMax(plan.getPriceMax())
                .currency(plan.getCurrency())
                .priceLabel(plan.getPriceLabel())
                .deliveryText(plan.getDeliveryText())
                .ctaLabel(plan.getCtaLabel())
                .ctaUrl(plan.getCtaUrl())
                .sortOrder(plan.getSortOrder())
                .isActive(plan.getIsActive())
                .items(items)
                .createdAt(plan.getCreatedAt())
                .updatedAt(plan.getUpdatedAt())
                .build();
    }

    private String resolveCode(String requestedCode, String fallbackName) {
        String raw = (requestedCode != null && !requestedCode.isBlank())
                ? requestedCode.trim()
                : SlugUtils.toSlug(fallbackName);
        String normalized = raw.toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9]+", "_")
                .replaceAll("^_+|_+$", "");
        if (normalized.isBlank()) {
            throw new IllegalArgumentException("Mã (code) không hợp lệ.");
        }
        return normalized.length() > 50 ? normalized.substring(0, 50) : normalized;
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
