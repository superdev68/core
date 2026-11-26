package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.*;
import com.examplesimpleshop.ecommerce.entity.Author;
import com.examplesimpleshop.ecommerce.entity.BlogCategory;
import com.examplesimpleshop.ecommerce.entity.PostStatus;
import com.examplesimpleshop.ecommerce.entity.Tag;
import com.examplesimpleshop.ecommerce.service.AdminBlogService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/blog")
@CrossOrigin(origins = "*")
public class AdminBlogController {

    private final AdminBlogService adminBlogService;

    public AdminBlogController(AdminBlogService adminBlogService) {
        this.adminBlogService = adminBlogService;
    }

    // ================= POSTS =================

    @GetMapping("/posts")
    public Page<BlogPostSummaryResponse> getPosts(
            @RequestParam(required = false) PostStatus status,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return adminBlogService.getAdminPosts(status, categoryId, keyword, page, size);
    }

    @GetMapping("/posts/{id}")
    public BlogPostDetailResponse getPostById(@PathVariable Long id) {
        return adminBlogService.getPostById(id);
    }

    @PostMapping("/posts")
    @ResponseStatus(HttpStatus.CREATED)
    public BlogPostDetailResponse createPost(@Valid @RequestBody BlogPostRequest request) {
        return adminBlogService.createPost(request);
    }

    @PutMapping("/posts/{id}")
    public BlogPostDetailResponse updatePost(
            @PathVariable Long id,
            @Valid @RequestBody BlogPostRequest request) {
        return adminBlogService.updatePost(id, request);
    }

    @DeleteMapping("/posts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePost(@PathVariable Long id) {
        adminBlogService.deletePost(id);
    }

    @PatchMapping("/posts/{id}/status")
    public BlogPostSummaryResponse updatePostStatus(
            @PathVariable Long id,
            @RequestParam PostStatus status) {
        return adminBlogService.updatePostStatus(id, status);
    }

    // ================= CATEGORIES =================

    @GetMapping("/categories")
    public List<BlogCategory> getCategories() {
        return adminBlogService.getAllCategories();
    }

    @GetMapping("/categories/tree")
    public List<BlogCategoryTreeResponse> getCategoryTree() {
        return adminBlogService.getCategoryTree();
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public BlogCategory createCategory(@Valid @RequestBody BlogCategoryRequest request) {
        return adminBlogService.createCategory(request);
    }

    @PutMapping("/categories/{id}")
    public BlogCategory updateCategory(
            @PathVariable Long id,
            @Valid @RequestBody BlogCategoryRequest request) {
        return adminBlogService.updateCategory(id, request);
    }

    @DeleteMapping("/categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(@PathVariable Long id) {
        adminBlogService.deleteCategory(id);
    }

    // ================= AUTHORS =================

    @GetMapping("/authors")
    public List<Author> getAuthors() {
        return adminBlogService.getAllAuthors();
    }

    @PostMapping("/authors")
    @ResponseStatus(HttpStatus.CREATED)
    public Author createAuthor(@Valid @RequestBody AuthorRequest request) {
        return adminBlogService.createAuthor(request);
    }

    @PutMapping("/authors/{id}")
    public Author updateAuthor(
            @PathVariable Long id,
            @Valid @RequestBody AuthorRequest request) {
        return adminBlogService.updateAuthor(id, request);
    }

    @DeleteMapping("/authors/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAuthor(@PathVariable Long id) {
        adminBlogService.deleteAuthor(id);
    }

    // ================= TAGS =================

    @GetMapping("/tags")
    public List<Tag> getTags() {
        return adminBlogService.getAllTags();
    }

    @PostMapping("/tags")
    @ResponseStatus(HttpStatus.CREATED)
    public Tag createTag(
            @RequestParam String name,
            @RequestParam(required = false) String slug) {
        return adminBlogService.createTag(name, slug);
    }

    @DeleteMapping("/tags/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTag(@PathVariable Long id) {
        adminBlogService.deleteTag(id);
    }

    // ================= DASHBOARD STATS =================

    @GetMapping("/stats")
    public BlogDashboardStatsResponse getStats() {
        return adminBlogService.getDashboardStats();
    }
}

