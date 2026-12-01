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
public class OrderStatusStatResponse {
    private String status;
    private long count;
    private BigDecimal totalAmount;
    private double percentage;
}
