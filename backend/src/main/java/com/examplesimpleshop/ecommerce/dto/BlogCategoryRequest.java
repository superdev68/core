package com.examplesimpleshop.ecommerce.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BlogCategoryRequest {

    @NotBlank(message = "Tên danh mục không được để trống")
    private String name;

    private String slug;

    private Long parentId;

    private String description;

    private Integer sortOrder = 0;
}

