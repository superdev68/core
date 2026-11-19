package com.examplesimpleshop.ecommerce.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class BrandRequest {

    @NotBlank(message = "Brand name is required")
    private String name;

    @NotBlank(message = "Brand logo/image URL is required")
    private String imageUrl;

    private String description;

    private Boolean active = true;

    private Integer displayOrder = 0;
}
