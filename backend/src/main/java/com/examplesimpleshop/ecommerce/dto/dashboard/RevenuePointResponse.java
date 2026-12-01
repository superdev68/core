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
public class RevenuePointResponse {
    private String key;
    private String label;
    private BigDecimal deliveredRevenue;
    private BigDecimal grossRevenue;
    private long orderCount;
}
