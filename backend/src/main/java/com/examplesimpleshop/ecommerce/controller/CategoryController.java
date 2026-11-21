package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.response.CategoryListV2Response;
import com.examplesimpleshop.ecommerce.entity.Category;
import com.examplesimpleshop.ecommerce.service.CategoryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    public List<Category> getAll(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String parentId) {
        return categoryService.getAll(keyword, parentId);
    }

    @GetMapping("/v2")
    public CategoryListV2Response getAllV2(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String parentId) {
        return categoryService.getAllV2(keyword, parentId);
    }

    @GetMapping("/{id}")
    public Category getById(@PathVariable String id) {
        return categoryService.getById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Category create(@Valid @RequestBody Category category) {
        return categoryService.create(category);
    }

    @PutMapping("/{id}")
    public Category update(@PathVariable String id, @Valid @RequestBody Category category) {
        return categoryService.update(id, category);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        categoryService.delete(id);
    }
}
