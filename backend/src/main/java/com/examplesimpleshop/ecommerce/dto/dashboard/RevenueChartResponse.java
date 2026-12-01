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
public class RevenueChartResponse {
    private String granularity; // day, month, quarter, year
    private int year;
    private Integer month;
    private BigDecimal totalDeliveredRevenue;
    private BigDecimal totalGrossRevenue;
    private long totalOrders;
    private List<RevenuePointResponse> points;
}
