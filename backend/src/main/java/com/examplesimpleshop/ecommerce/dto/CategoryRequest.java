package com.examplesimpleshop.ecommerce.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CategoryRequest {

    @NotBlank(message = "Category name is required")
    @Size(max = 255, message = "Category name must not exceed 255 characters")
    private String name;

    @Size(max = 500, message = "Description must not exceed 500 characters")
    private String description;

    private String parentId;

    public String getCleanParentId() {
        if (parentId == null || parentId.trim().isEmpty()) {
            return null;
        }
        return parentId.trim();
    }
}
