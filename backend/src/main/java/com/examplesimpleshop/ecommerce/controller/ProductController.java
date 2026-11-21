package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.ProductRequest;
import com.examplesimpleshop.ecommerce.dto.response.ProductListV2Response;
import com.examplesimpleshop.ecommerce.entity.Product;
import com.examplesimpleshop.ecommerce.service.ProductService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public List<Product> getAll(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) Boolean isOffer) {
        return productService.getAll(keyword, categoryId, brandId, isOffer);
    }

    @GetMapping("/{id}")
    public Product getById(@PathVariable String id) {
        return productService.getById(id);
    }

    @GetMapping("/slug/{slug}")
    public Product getBySlug(@PathVariable String slug) {
        return productService.getBySlug(slug);
    }

    /**
     * Upload ảnh nhanh cho sản phẩm (trả về đường dẫn ảnh vừa tải lên).
     */
    @PostMapping("/upload")
    public ResponseEntity<Map<String, Object>> uploadImage(@RequestParam("file") MultipartFile file) {
        String url = productService.saveUploadedFile(file, "products");
        Map<String, Object> response = new HashMap<>();
        response.put("url", url);
        response.put("fileName", file.getOriginalFilename());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Tạo sản phẩm bằng multipart/form-data (cho phép gửi trực tiếp file ảnh chính và gallery files).
     */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Product createMultipart(@Valid @ModelAttribute ProductRequest request) {
        return productService.create(request);
    }

    /**
     * Tạo sản phẩm bằng raw JSON.
     */
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Product createJson(@Valid @RequestBody ProductRequest request) {
        return productService.create(request);
    }

    /**
     * Cập nhật sản phẩm bằng multipart/form-data (cho phép gửi trực tiếp file ảnh chính và gallery files).
     */
    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Product updateMultipart(@PathVariable String id, @Valid @ModelAttribute ProductRequest request) {
        return productService.update(id, request);
    }

    /**
     * Cập nhật sản phẩm bằng raw JSON.
     */
    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Product updateJson(@PathVariable String id, @Valid @RequestBody ProductRequest request) {
        return productService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id) {
        productService.delete(id);
    }

    @GetMapping("/v2")
    public ProductListV2Response getAllV2(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String categoryId) {
        return productService.getAllV2(keyword, categoryId);
    }
}
