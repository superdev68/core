package com.examplesimpleshop.ecommerce.dto.response;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
public class CategoryTreeResponse {
    private String id;
    private String name;
    private String description;
    private String link;
    private String icon;
    private String parentId;
    private String parentName;
    private Long productCount = 0L;
    private Long subCategoryCount = 0L;
    private LocalDateTime createdDate;
    private LocalDateTime modifiedDate;
    private List<CategoryTreeResponse> children = new ArrayList<>();

    public CategoryTreeResponse() {
    }

    public CategoryTreeResponse(String id, String name, String description, String link, String icon, String parentId,
                                String parentName, Long productCount, Long subCategoryCount,
                                LocalDateTime createdDate, LocalDateTime modifiedDate) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.link = link;
        this.icon = icon;
        this.parentId = parentId;
        this.parentName = parentName;
        this.productCount = productCount != null ? productCount : 0L;
        this.subCategoryCount = subCategoryCount != null ? subCategoryCount : 0L;
        this.createdDate = createdDate;
        this.modifiedDate = modifiedDate;
        this.children = new ArrayList<>();
    }
}
