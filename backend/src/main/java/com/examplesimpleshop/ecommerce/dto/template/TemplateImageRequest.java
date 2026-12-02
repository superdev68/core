package com.examplesimpleshop.ecommerce.dto.template;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class TemplateImageRequest {
    private String url;
    private String alt;
    private Integer sortOrder = 0;
}
