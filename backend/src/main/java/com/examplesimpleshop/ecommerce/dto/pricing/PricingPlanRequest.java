package com.examplesimpleshop.ecommerce.dto.pricing;

import com.examplesimpleshop.ecommerce.entity.PriceType;
import com.examplesimpleshop.ecommerce.entity.PricingPlanItemType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class PricingPlanRequest {
    @NotNull(message = "Vui lòng chọn bảng giá")
    private Long pricingTableId;

    @Size(max = 50)
    private String code;

    @NotBlank(message = "Tên gói không được để trống")
    @Size(max = 150)
    private String name;

    @Size(max = 255)
    private String tagline;

    private String description;

    @Size(max = 50)
    private String badgeText;

    private Boolean isFeatured = false;

    private PriceType priceType = PriceType.from;

    private Long priceMin;

    private Long priceMax;

    @Size(max = 3)
    private String currency = "VND";

    @Size(max = 100)
    private String priceLabel;

    @Size(max = 150)
    private String deliveryText;

    @Size(max = 100)
    private String ctaLabel;

    @Size(max = 500)
    private String ctaUrl;

    private Integer sortOrder = 0;

    private Boolean isActive = true;

    private List<PlanItemInput> items;

    @Data
    public static class PlanItemInput {
        private PricingPlanItemType itemType = PricingPlanItemType.feature;
        private String content;
        private Integer sortOrder;
    }
}
