package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.*;
import com.examplesimpleshop.ecommerce.entity.BlogCategory;
import com.examplesimpleshop.ecommerce.entity.Tag;
import com.examplesimpleshop.ecommerce.service.BlogService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/blog")
@CrossOrigin(origins = "*")
public class BlogController {

    private final BlogService blogService;

    public BlogController(BlogService blogService) {
        this.blogService = blogService;
    }

    /**
     * Lấy danh sách bài viết đã xuất bản (public) có phân trang và lọc theo danh mục, tag, từ khóa.
     */
    @GetMapping("/posts")
    public Page<BlogPostSummaryResponse> getPublishedPosts(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "9") int size) {
        return blogService.getPublishedPosts(category, tag, keyword, page, size);
    }

    /**
     * Lấy chi tiết bài viết theo slug (tự động tăng view_count).
     */
    @GetMapping("/posts/{slug}")
    public BlogPostDetailResponse getPostBySlug(@PathVariable String slug) {
        return blogService.getPostBySlug(slug);
    }

    /**
     * Lấy bài viết liên quan theo ID bài viết.
     */
    @GetMapping("/posts/{id}/related")
    public List<BlogPostSummaryResponse> getRelatedPosts(
            @PathVariable Long id,
            @RequestParam(defaultValue = "4") int limit) {
        return blogService.getRelatedPosts(id, limit);
    }

    /**
     * Lấy danh sách bài viết mới nhất (cho sidebar / widget).
     */
    @GetMapping("/posts/latest")
    public List<BlogPostSummaryResponse> getLatestPosts(
            @RequestParam(defaultValue = "5") int limit) {
        return blogService.getLatestPosts(limit);
    }

    /**
     * Lấy danh sách bài viết xem nhiều nhất (phổ biến).
     */
    @GetMapping("/posts/popular")
    public List<BlogPostSummaryResponse> getPopularPosts(
            @RequestParam(defaultValue = "5") int limit) {
        return blogService.getPopularPosts(limit);
    }

    /**
     * Lấy danh sách danh mục blog.
     */
    @GetMapping("/categories")
    public List<BlogCategory> getCategories() {
        return blogService.getAllCategories();
    }

    /**
     * Lấy danh mục blog dạng cây phân cấp.
     */
    @GetMapping("/categories/tree")
    public List<BlogCategoryTreeResponse> getCategoryTree() {
        return blogService.getCategoryTree();
    }

    /**
     * Lấy danh sách thẻ tag blog.
     */
    @GetMapping("/tags")
    public List<Tag> getTags() {
        return blogService.getAllTags();
    }

    /**
     * Ghi nhận sự kiện chia sẻ bài viết (share event).
     */
    @PostMapping("/posts/{id}/share")
    public ResponseEntity<Map<String, Object>> recordShare(
            @PathVariable Long id,
            @Valid @RequestBody ShareEventRequest request) {
        long newCount = blogService.recordShare(id, request.getChannel());
        return ResponseEntity.ok(Map.of(
                "success", true,
                "shareCount", newCount,
                "channel", request.getChannel()
        ));
    }
}

