package com.examplesimpleshop.ecommerce.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BlogDashboardStatsResponse {

    private long totalPosts;
    private long publishedPosts;
    private long draftPosts;
    private long archivedPosts;
    private long totalViews;
    private long totalShares;
    private long totalCategories;
    private long totalAuthors;
}

