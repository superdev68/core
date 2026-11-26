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
public class BlogPostDetailResponse extends BlogPostSummaryResponse {

    private String content;
    private List<BlogPostSummaryResponse> relatedPosts = new ArrayList<>();
}

