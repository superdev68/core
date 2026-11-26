package com.examplesimpleshop.ecommerce.dto;

import com.examplesimpleshop.ecommerce.entity.PostStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BlogPostRequest {

    @NotBlank(message = "Tiêu đề bài viết không được để trống")
    private String title;

    private String slug;

    @NotNull(message = "Danh mục bài viết không được để trống")
    private Long categoryId;

    private Long authorId;

    private String excerpt;

    @NotBlank(message = "Nội dung bài viết không được để trống")
    private String content;

    private String thumbnailUrl;

    private Integer readMinutes;

    private PostStatus status = PostStatus.draft;

    private LocalDateTime publishedAt;

    private List<String> tagNames = new ArrayList<>();

    private List<Long> relatedPostIds = new ArrayList<>();
}

