package com.examplesimpleshop.ecommerce.dto.pricing;

import com.examplesimpleshop.ecommerce.entity.PriceType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PricingPackageResponse {
    private Long id;
    private Long pricingTableId;
    private String name;
    private String slug;
    private String shortDescription;
    private String description;
    private PriceType priceType;
    private BigDecimal priceMin;
    private BigDecimal priceMax;
    private String priceLabel;
    private String currency;
    private String duration;
    private String buttonText;
    private String buttonUrl;
    private Boolean isFeatured;
    private Boolean isActive;
    private Integer sortOrder;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
