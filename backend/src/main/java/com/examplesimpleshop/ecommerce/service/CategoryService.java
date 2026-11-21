package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.response.CategoryListV2Response;
import com.examplesimpleshop.ecommerce.entity.Category;
import com.examplesimpleshop.ecommerce.mapper.CategoryV2Mapper;
import com.examplesimpleshop.ecommerce.repository.CategoryRepository;
import com.examplesimpleshop.ecommerce.repository.ProductRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final CategoryV2Mapper categoryV2Mapper;

    public CategoryService(CategoryRepository categoryRepository,
                           ProductRepository productRepository,
                           CategoryV2Mapper categoryV2Mapper) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.categoryV2Mapper = categoryV2Mapper;
    }

    public List<Category> getAll(String keyword, String parentId) {
        return categoryRepository.searchCategories(
                (keyword != null && !keyword.isBlank()) ? keyword.trim() : null,
                (parentId != null && !parentId.isBlank()) ? parentId.trim() : null
        );
    }

    public List<Category> getAll() {
        return getAll(null, null);
    }

    public CategoryListV2Response getAllV2(String keyword, String parentId) {
        long start = System.currentTimeMillis();

        List<CategoryListV2Response.CategoryV2Response> result = getAll(keyword, parentId).stream()
                .map(categoryV2Mapper::toResponse)
                .toList();

        return new CategoryListV2Response(
                "*[_type=='category']",
                result,
                List.of("s1:dVvsZg"),
                System.currentTimeMillis() - start
        );
    }

    public Category getById(String id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Category not found with id: " + id));
    }

    public Category create(Category category) {
        if (categoryRepository.existsByNameIgnoreCase(category.getName())) {
            throw new IllegalArgumentException("Category name already exists.");
        }
        return categoryRepository.save(category);
    }

    public Category update(String id, Category input) {
        Category category = getById(id);
        category.setName(input.getName());
        category.setDescription(input.getDescription());
        return categoryRepository.save(category);
    }

    public void delete(String id) {
        if (productRepository.existsByCategoryId(id)) {
            throw new IllegalArgumentException("Cannot delete a category that still has products.");
        }
        Category category = getById(id);
        categoryRepository.delete(category);
    }
}
