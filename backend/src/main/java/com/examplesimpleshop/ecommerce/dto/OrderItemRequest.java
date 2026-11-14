package com.examplesimpleshop.ecommerce.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class OrderItemRequest {

    @NotNull
    private String productId;

    @NotNull
    @Min(1)
    private Integer quantity;
}
