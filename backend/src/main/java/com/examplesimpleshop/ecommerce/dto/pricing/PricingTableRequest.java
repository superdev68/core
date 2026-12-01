package com.examplesimpleshop.ecommerce.dto.pricing;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class PricingTableRequest {
    @Size(max = 50)
    private String code;

    @NotBlank(message = "Tên bảng giá không được để trống")
    @Size(max = 150)
    private String name;

    @Size(max = 255)
    private String heading;

    private String description;

    private Boolean isActive = true;
}
