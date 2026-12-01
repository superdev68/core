package com.examplesimpleshop.ecommerce.dto.dashboard;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class DashboardSummaryResponse {
    private BigDecimal deliveredRevenue;
    private BigDecimal grossRevenue;
    private long totalOrders;
    private long deliveredOrders;
    private long pendingOrders;
    private long cancelledOrders;
    private long totalCustomers;
    private long totalUsers;
    private long totalProducts;
    private long totalStock;
    private long outOfStockProducts;
    private long lowStockProducts;
    private BigDecimal totalInventoryValue;
    private long categories;
    private long brands;
    private long contacts;
    private long blogPosts;
}
