package com.examplesimpleshop.ecommerce.dto;

import com.examplesimpleshop.ecommerce.entity.PostStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BlogPostSummaryResponse {

    private Long id;
    private String title;
    private String slug;
    private String excerpt;
    private String thumbnailUrl;
    private Integer readMinutes;
    private PostStatus status;
    private Long viewCount;
    private Long shareCount;
    private LocalDateTime publishedAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private CategorySummary category;
    private AuthorSummary author;
    private List<TagSummary> tags;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CategorySummary {
        private Long id;
        private String name;
        private String slug;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AuthorSummary {
        private Long id;
        private String name;
        private String avatarUrl;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TagSummary {
        private Long id;
        private String name;
        private String slug;
    }
}

