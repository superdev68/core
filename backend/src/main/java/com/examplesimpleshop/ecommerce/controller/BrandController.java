package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.BrandRequest;
import com.examplesimpleshop.ecommerce.entity.Brand;
import com.examplesimpleshop.ecommerce.service.BrandService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/brands")
public class BrandController {

    private final BrandService brandService;

    public BrandController(BrandService brandService) {
        this.brandService = brandService;
    }

    @GetMapping
    public List<Brand> getAll(@RequestParam(required = false) Boolean active) {
        return brandService.getAll(active);
    }

    @GetMapping("/{id}")
    public Brand getById(@PathVariable Long id) {
        return brandService.getById(id);
    }

    @PostMapping("/upload")
    public ResponseEntity<Map<String, Object>> uploadImage(@RequestParam("file") MultipartFile file) {
        Map<String, Object> response = brandService.uploadImage(file);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Tạo brand bằng form-data (gồm name, description, active, displayOrder, và file ảnh 'image' hoặc 'file').
     */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Brand createMultipart(@Valid @ModelAttribute BrandRequest request) {
        return brandService.create(request);
    }

    /**
     * Tạo brand bằng raw JSON.
     */
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Brand createJson(@Valid @RequestBody BrandRequest request) {
        return brandService.create(request);
    }

    /**
     * Cập nhật brand bằng form-data (file ảnh 'image' hoặc 'file' là tùy chọn, không gửi sẽ giữ ảnh cũ).
     */
    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Brand updateMultipart(@PathVariable Long id, @Valid @ModelAttribute BrandRequest request) {
        return brandService.update(id, request);
    }

    /**
     * Cập nhật brand bằng raw JSON.
     */
    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Brand updateJson(@PathVariable Long id, @Valid @RequestBody BrandRequest request) {
        return brandService.update(id, request);
    }

    @PatchMapping("/{id}/toggle-active")
    public Brand toggleActive(@PathVariable Long id) {
        return brandService.toggleActive(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        brandService.delete(id);
    }
}
