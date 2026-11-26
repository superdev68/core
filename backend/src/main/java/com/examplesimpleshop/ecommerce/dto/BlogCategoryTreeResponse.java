package com.examplesimpleshop.ecommerce.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BlogCategoryTreeResponse {

    private Long id;
    private String name;
    private String slug;
    private String description;
    private Integer sortOrder;
    private Long parentId;
    private long postCount;
    private List<BlogCategoryTreeResponse> children = new ArrayList<>();
}

