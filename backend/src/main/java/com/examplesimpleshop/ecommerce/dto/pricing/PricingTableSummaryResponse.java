package com.examplesimpleshop.ecommerce.dto.pricing;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PricingTableSummaryResponse {
    private Long id;
    private Long categoryId;
    private String categoryName;
    private String categorySlug;
    private String title;
    private String subtitle;
    private String description;
    private String slug;
    private Integer status;
    private Integer sortOrder;
    private long packageCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
