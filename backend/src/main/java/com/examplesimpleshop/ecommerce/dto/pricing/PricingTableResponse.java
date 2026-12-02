package com.examplesimpleshop.ecommerce.dto.pricing;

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
public class PricingTableResponse {
    private Long id;
    private String code;
    private String name;
    private String heading;
    private String description;
    private Boolean isActive;
    private long planCount;
    private List<PricingPlanResponse> plans;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
