package com.examplesimpleshop.ecommerce.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class InventoryStatsResponse {
    private long totalProducts;
    private long totalStockQuantity;
    private BigDecimal totalInventoryValue;
    private long outOfStockCount;
    private long lowStockCount;
    private long inStockCount;
    private int lowStockThreshold;
    private List<InventoryProductItemResponse> items;
}
