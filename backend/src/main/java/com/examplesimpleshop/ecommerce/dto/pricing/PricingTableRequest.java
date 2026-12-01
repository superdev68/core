package com.examplesimpleshop.ecommerce.dto.pricing;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class PricingTableRequest {
    @NotNull(message = "Vui lòng chọn danh mục bảng giá")
    private Long categoryId;

    @NotBlank(message = "Tiêu đề bảng giá không được để trống")
    @Size(max = 255)
    private String title;

    @Size(max = 500)
    private String subtitle;

    private String description;

    @Size(max = 255)
    private String slug;

    private Integer status = 1;

    private Integer sortOrder = 0;
}
