package com.examplesimpleshop.ecommerce.dto.pricing;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class PricingCategoryRequest {
    @NotBlank(message = "Tên danh mục không được để trống")
    @Size(max = 255)
    private String name;

    @Size(max = 255)
    private String slug;

    private String description;

    private Integer status = 1;

    private Integer sortOrder = 0;
}
