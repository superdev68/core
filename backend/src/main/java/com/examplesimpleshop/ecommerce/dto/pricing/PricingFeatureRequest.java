package com.examplesimpleshop.ecommerce.dto.pricing;

import com.examplesimpleshop.ecommerce.entity.FeatureValueType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class PricingFeatureRequest {
    @NotBlank(message = "Tên tính năng không được để trống")
    @Size(max = 255)
    private String name;

    private String description;

    @Size(max = 255)
    private String groupName;

    private FeatureValueType valueType = FeatureValueType.TEXT;

    private Integer sortOrder = 0;

    private Boolean isActive = true;
}
