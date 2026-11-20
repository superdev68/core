package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.ProductRequest;
import com.examplesimpleshop.ecommerce.dto.response.ProductListV2Response;
import com.examplesimpleshop.ecommerce.entity.Category;
import com.examplesimpleshop.ecommerce.entity.Product;
import com.examplesimpleshop.ecommerce.mapper.CategoryContext;
import com.examplesimpleshop.ecommerce.mapper.ProductV2Mapper;
import com.examplesimpleshop.ecommerce.repository.CategoryAttributeRepository;
import com.examplesimpleshop.ecommerce.repository.CategoryRepository;
import com.examplesimpleshop.ecommerce.repository.ProductRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ProductService {
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final CategoryAttributeRepository categoryAttributeRepository;
    private final ProductV2Mapper productV2Mapper;

    public ProductService(ProductRepository productRepository, CategoryRepository categoryRepository,
                          CategoryAttributeRepository categoryAttributeRepository, ProductV2Mapper productV2Mapper) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.categoryAttributeRepository = categoryAttributeRepository;
        this.productV2Mapper = productV2Mapper;
    }

    public List<Product> getAll(String keyword, String categoryId) {
        if (keyword != null && !keyword.isBlank()) {
            return productRepository.findByNameContainingIgnoreCase(keyword);
        }
        if (categoryId != null) {
            return productRepository.findByCategoryId(categoryId);
        }
        return productRepository.findAll();
    }

    public Product getById(String id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Product not found with id: " + id));
    }

    public Product create(ProductRequest request) {
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new IllegalArgumentException("Category not found."));

        Product product = new Product();
        copyFields(product, request, category);
        return productRepository.save(product);
    }

    public Product update(String id, ProductRequest request) {
        Product product = getById(id);
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new IllegalArgumentException("Category not found."));
        copyFields(product, request, category);
        return productRepository.save(product);
    }

    public void delete(String id) {
        Product product = getById(id);
        productRepository.delete(product);
    }

    private void copyFields(Product product, ProductRequest request, Category category) {
        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setPrice(request.getPrice());
        product.setStock(request.getStock());
        product.setImageUrl(request.getImageUrl());
        product.setCategory(category);
    }

    public ProductListV2Response getAllV2(String keyword, String categoryId) {
        long start = System.currentTimeMillis();

        CategoryContext ctx = new CategoryContext(
                categoryRepository.findAll(),
                categoryAttributeRepository.findAllByOrderBySortOrderAsc());

        List<ProductListV2Response.ProductV2Response> result = getAll(keyword, categoryId).stream()
                .map(p -> productV2Mapper.toResponse(p, ctx))
                .toList();

        return new ProductListV2Response(result, System.currentTimeMillis() - start);
    }
}