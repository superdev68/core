package com.examplesimpleshop.ecommerce.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ContactConsultServiceRequest {
    @Size(max = 50)
    private String code;

    @NotBlank(message = "Tên dịch vụ không được để trống")
    @Size(max = 150)
    private String name;

    private Integer sortOrder = 0;

    private Boolean isActive = true;
}
