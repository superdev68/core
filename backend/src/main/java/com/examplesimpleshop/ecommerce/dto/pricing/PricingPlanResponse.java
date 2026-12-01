package com.examplesimpleshop.ecommerce.dto.pricing;

import com.examplesimpleshop.ecommerce.entity.PriceType;
import com.examplesimpleshop.ecommerce.entity.PricingPlanItemType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PricingPlanResponse {
    private Long id;
    private Long pricingTableId;
    private String code;
    private String name;
    private String tagline;
    private String description;
    private String badgeText;
    private Boolean isFeatured;
    private PriceType priceType;
    private Long priceMin;
    private Long priceMax;
    private String currency;
    private String priceLabel;
    private String deliveryText;
    private String ctaLabel;
    private String ctaUrl;
    private Integer sortOrder;
    private Boolean isActive;
    private List<PlanItemResponse> items;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PlanItemResponse {
        private Long id;
        private PricingPlanItemType itemType;
        private String content;
        private Integer sortOrder;
    }
}
