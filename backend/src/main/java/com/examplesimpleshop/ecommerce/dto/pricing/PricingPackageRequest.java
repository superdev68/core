package com.examplesimpleshop.ecommerce.dto.pricing;

import com.examplesimpleshop.ecommerce.entity.PriceType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class PricingPackageRequest {
    @NotNull(message = "Vui lòng chọn bảng giá")
    private Long pricingTableId;

    @NotBlank(message = "Tên gói không được để trống")
    @Size(max = 255)
    private String name;

    @Size(max = 255)
    private String slug;

    @Size(max = 500)
    private String shortDescription;

    private String description;

    private PriceType priceType = PriceType.fixed;

    private BigDecimal priceMin;

    private BigDecimal priceMax;

    @Size(max = 100)
    private String priceLabel;

    @Size(max = 10)
    private String currency = "VND";

    @Size(max = 100)
    private String duration;

    @Size(max = 100)
    private String buttonText = "Liên hệ";

    @Size(max = 500)
    private String buttonUrl;

    private Boolean isFeatured = false;

    private Boolean isActive = true;

    private Integer sortOrder = 0;
}
