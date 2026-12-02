package com.examplesimpleshop.ecommerce.dto.template;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TemplateTagRequest {

    @NotBlank(message = "Tên thẻ (Tag) không được để trống.")
    @Size(max = 100)
    private String name;

    @Size(max = 100)
    private String slug;
}
