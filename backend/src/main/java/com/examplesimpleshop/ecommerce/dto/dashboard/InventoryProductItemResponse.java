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
public class InventoryProductItemResponse {
    private String productId;
    private String name;
    private String imageUrl;
    private String categoryName;
    private String brandName;
    private BigDecimal price;
    private int stock;
    private BigDecimal stockValue;
    private String stockStatus; // OUT_OF_STOCK, LOW_STOCK, IN_STOCK
}
