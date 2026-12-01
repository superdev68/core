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
public class ProductSalesStatResponse {
    private String productId;
    private String name;
    private String imageUrl;
    private String categoryName;
    private String brandName;
    private BigDecimal price;
    private int stock;
    private long soldQuantity;
    private BigDecimal revenue;
}
