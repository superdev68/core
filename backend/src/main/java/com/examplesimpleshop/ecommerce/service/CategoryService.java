package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.CategoryRequest;
import com.examplesimpleshop.ecommerce.dto.response.CategoryListV2Response;
import com.examplesimpleshop.ecommerce.dto.response.CategoryTreeResponse;
import com.examplesimpleshop.ecommerce.entity.Category;
import com.examplesimpleshop.ecommerce.mapper.CategoryV2Mapper;
import com.examplesimpleshop.ecommerce.repository.CategoryRepository;
import com.examplesimpleshop.ecommerce.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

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
        List<Category> categories = categoryRepository.searchCategories(
                (keyword != null && !keyword.isBlank()) ? keyword.trim() : null,
                (parentId != null && !parentId.isBlank()) ? parentId.trim() : null
        );

        enrichCategoriesMetadata(categories);
        return categories;
    }

    public List<Category> getAll() {
        return getAll(null, null);
    }

    public Category getById(String id) {
        Category category = categoryRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Category not found with id: " + id));

        enrichCategoryMetadata(category);
        return category;
    }

    /**
     * Lấy cấu trúc cây phân cấp danh mục (Tree)
     */
    public List<CategoryTreeResponse> getTree() {
        List<Category> allCategories = categoryRepository.findAllByDeletedDateIsNull();
        enrichCategoriesMetadata(allCategories);

        Map<String, CategoryTreeResponse> nodeMap = new LinkedHashMap<>();
        for (Category c : allCategories) {
            CategoryTreeResponse node = new CategoryTreeResponse(
                    c.getId(),
                    c.getName(),
                    c.getDescription(),
                    c.getLink(),
                    c.getIcon(),
                    c.getParentId(),
                    c.getParentName(),
                    c.getProductCount(),
                    c.getSubCategoryCount(),
                    c.getCreatedDate(),
                    c.getModifiedDate()
            );
            nodeMap.put(c.getId(), node);
        }

        List<CategoryTreeResponse> rootNodes = new ArrayList<>();
        for (CategoryTreeResponse node : nodeMap.values()) {
            if (node.getParentId() != null && nodeMap.containsKey(node.getParentId())) {
                nodeMap.get(node.getParentId()).getChildren().add(node);
            } else {
                rootNodes.add(node);
            }
        }

        return rootNodes;
    }

    /**
     * Lấy danh sách các danh mục có thể làm cha (loại trừ chính category đang xét và toàn bộ con cháu của nó để tránh vòng lặp)
     */
    public List<Category> getPotentialParents(String excludeId) {
        List<Category> allCategories = categoryRepository.findAllByDeletedDateIsNull();
        enrichCategoriesMetadata(allCategories);

        if (excludeId == null || excludeId.isBlank()) {
            return allCategories;
        }

        Set<String> descendantIds = getAllDescendantIds(excludeId);
        descendantIds.add(excludeId);

        return allCategories.stream()
                .filter(c -> !descendantIds.contains(c.getId()))
                .collect(Collectors.toList());
    }

    @Transactional
    public Category create(CategoryRequest request) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Category name is required.");
        }

        String name = request.getName().trim();
        if (categoryRepository.existsByNameIgnoreCaseAndDeletedDateIsNull(name)) {
            throw new IllegalArgumentException("Category name already exists: " + name);
        }

        String parentId = request.getCleanParentId();
        if (parentId != null) {
            if (!categoryRepository.existsByIdAndDeletedDateIsNull(parentId)) {
                throw new IllegalArgumentException("Parent category does not exist with id: " + parentId);
            }
        }

        Category category = new Category();
        category.setName(name);
        category.setDescription(request.getDescription());
        category.setLink(request.getCleanLink());
        category.setIcon(parentId == null ? request.getCleanIcon() : null);
        category.setParentId(parentId);

        Category saved = categoryRepository.save(category);
        enrichCategoryMetadata(saved);
        return saved;
    }

    @Transactional
    public Category create(Category category) {
        CategoryRequest request = new CategoryRequest();
        request.setName(category.getName());
        request.setDescription(category.getDescription());
        request.setLink(category.getLink());
        request.setIcon(category.getIcon());
        request.setParentId(category.getParentId());
        return create(request);
    }

    @Transactional
    public Category update(String id, CategoryRequest request) {
        Category category = categoryRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Category not found with id: " + id));

        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Category name is required.");
        }

        String name = request.getName().trim();
        if (categoryRepository.existsByNameIgnoreCaseAndIdNotAndDeletedDateIsNull(name, id)) {
            throw new IllegalArgumentException("Category name already exists: " + name);
        }

        String parentId = request.getCleanParentId();
        if (parentId != null) {
            if (id.equals(parentId)) {
                throw new IllegalArgumentException("A category cannot be its own parent.");
            }
            if (!categoryRepository.existsByIdAndDeletedDateIsNull(parentId)) {
                throw new IllegalArgumentException("Parent category does not exist with id: " + parentId);
            }
            if (isDescendant(parentId, id)) {
                throw new IllegalArgumentException("Cannot set a descendant category as parent (circular reference detected).");
            }
        }

        category.setName(name);
        category.setDescription(request.getDescription());
        category.setLink(request.getCleanLink());
        category.setIcon(parentId == null ? request.getCleanIcon() : null);
        category.setParentId(parentId);

        Category saved = categoryRepository.save(category);
        enrichCategoryMetadata(saved);
        return saved;
    }

    @Transactional
    public Category update(String id, Category input) {
        CategoryRequest request = new CategoryRequest();
        request.setName(input.getName());
        request.setDescription(input.getDescription());
        request.setLink(input.getLink());
        request.setIcon(input.getIcon());
        request.setParentId(input.getParentId());
        return update(id, request);
    }

    @Transactional
    public void delete(String id) {
        Category category = categoryRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Category not found with id: " + id));

        if (productRepository.existsByCategoryIdAndDeletedDateIsNull(id)) {
            throw new IllegalArgumentException("Cannot delete a category that still has products.");
        }

        if (categoryRepository.existsByParentIdAndDeletedDateIsNull(id)) {
            throw new IllegalArgumentException("Cannot delete a category that has subcategories. Please reassign or delete subcategories first.");
        }

        category.setDeletedDate(LocalDateTime.now());
        categoryRepository.save(category);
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

    private void enrichCategoryMetadata(Category category) {
        if (category == null) return;

        if (category.getParentId() != null && !category.getParentId().isBlank()) {
            categoryRepository.findByIdAndDeletedDateIsNull(category.getParentId())
                    .ifPresent(parent -> category.setParentName(parent.getName()));
        }

        if (category.getId() != null) {
            category.setProductCount(productRepository.countByCategoryIdAndDeletedDateIsNull(category.getId()));
            category.setSubCategoryCount(categoryRepository.countByParentIdAndDeletedDateIsNull(category.getId()));
        }
    }

    private void enrichCategoriesMetadata(List<Category> categories) {
        if (categories == null || categories.isEmpty()) return;

        List<Category> allActive = categoryRepository.findAllByDeletedDateIsNull();

        Map<String, String> categoryNames = allActive.stream()
                .collect(Collectors.toMap(Category::getId, Category::getName, (a, b) -> a));

        Map<String, Long> subCategoryCounts = allActive.stream()
                .filter(c -> c.getParentId() != null && !c.getParentId().isBlank())
                .collect(Collectors.groupingBy(Category::getParentId, Collectors.counting()));

        for (Category category : categories) {
            if (category.getParentId() != null && categoryNames.containsKey(category.getParentId())) {
                category.setParentName(categoryNames.get(category.getParentId()));
            }

            if (category.getId() != null) {
                category.setProductCount(productRepository.countByCategoryIdAndDeletedDateIsNull(category.getId()));
                category.setSubCategoryCount(subCategoryCounts.getOrDefault(category.getId(), 0L));
            }
        }
    }

    private boolean isDescendant(String currentId, String ancestorId) {
        if (currentId == null || ancestorId == null) {
            return false;
        }
        String nextParentId = currentId;
        Set<String> visited = new HashSet<>();
        while (nextParentId != null && !visited.contains(nextParentId)) {
            if (nextParentId.equals(ancestorId)) {
                return true;
            }
            visited.add(nextParentId);
            Optional<Category> parentOpt = categoryRepository.findByIdAndDeletedDateIsNull(nextParentId);
            if (parentOpt.isEmpty()) {
                break;
            }
            nextParentId = parentOpt.get().getParentId();
        }
        return false;
    }

    private Set<String> getAllDescendantIds(String categoryId) {
        Set<String> descendants = new HashSet<>();
        collectDescendantIds(categoryId, descendants);
        return descendants;
    }

    private void collectDescendantIds(String categoryId, Set<String> result) {
        List<Category> children = categoryRepository.findByParentIdAndDeletedDateIsNull(categoryId);
        for (Category child : children) {
            if (result.add(child.getId())) {
                collectDescendantIds(child.getId(), result);
            }
        }
    }
}
