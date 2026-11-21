package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.CategoryRequest;
import com.examplesimpleshop.ecommerce.dto.response.CategoryListV2Response;
import com.examplesimpleshop.ecommerce.dto.response.CategoryTreeResponse;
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

    /**
     * Lấy danh sách danh mục (có lọc theo từ khóa và/hoặc parentId).
     * Truyền parentId='root' để lấy các danh mục gốc.
     */
    @GetMapping
    public List<Category> getAll(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String parentId) {
        return categoryService.getAll(keyword, parentId);
    }

    /**
     * Lấy cấu trúc cây danh mục đa cấp (dùng cho menu hoặc hiển thị phân cấp quản trị).
     */
    @GetMapping("/tree")
    public List<CategoryTreeResponse> getTree() {
        return categoryService.getTree();
    }

    /**
     * Lấy danh sách các danh mục có thể làm cha (loại trừ category hiện tại và các con cháu của nó).
     */
    @GetMapping("/parents")
    public List<Category> getPotentialParents(@RequestParam(required = false) String excludeId) {
        return categoryService.getPotentialParents(excludeId);
    }

    /**
     * Endpoint API V2 tương thích hệ thống customer Sanity-like GraphQL/V2 format.
     */
    @GetMapping("/v2")
    public CategoryListV2Response getAllV2(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String parentId) {
        return categoryService.getAllV2(keyword, parentId);
    }

    /**
     * Lấy chi tiết một danh mục theo ID.
     */
    @GetMapping("/{id}")
    public Category getById(@PathVariable String id) {
        return categoryService.getById(id);
    }

    /**
     * Tạo mới danh mục (Admin).
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Category create(@Valid @RequestBody CategoryRequest request) {
        return categoryService.create(request);
    }

    /**
     * Cập nhật danh mục theo ID (Admin).
     */
    @PutMapping("/{id}")
    public Category update(@PathVariable String id, @Valid @RequestBody CategoryRequest request) {
        return categoryService.update(id, request);
    }

    /**
     * Xóa danh mục theo ID (Admin).
     * Chỉ xóa được nếu danh mục không chứa sản phẩm và không chứa danh mục con.
     */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        categoryService.delete(id);
    }
}
