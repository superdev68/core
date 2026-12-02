package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.BannerRequest;
import com.examplesimpleshop.ecommerce.entity.Banner;
import com.examplesimpleshop.ecommerce.service.BannerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/banners")
public class BannerController {

    private final BannerService bannerService;

    public BannerController(BannerService bannerService) {
        this.bannerService = bannerService;
    }

    @GetMapping
    public List<Banner> getAll(@RequestParam(required = false) Boolean active) {
        return bannerService.getAll(active);
    }

    @GetMapping("/{id}")
    public Banner getById(@PathVariable Long id) {
        return bannerService.getById(id);
    }

    @PostMapping("/upload")
    public ResponseEntity<Map<String, Object>> uploadImage(@RequestParam("file") MultipartFile file) {
        Map<String, Object> response = bannerService.uploadImage(file);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Tạo banner bằng form-data (gồm title, description, linkUrl, active, displayOrder, và file ảnh 'image' hoặc 'file').
     */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Banner createMultipart(@Valid @ModelAttribute BannerRequest request) {
        return bannerService.create(request);
    }

    /**
     * Tạo banner bằng raw JSON.
     */
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Banner createJson(@Valid @RequestBody BannerRequest request) {
        return bannerService.create(request);
    }

    /**
     * Cập nhật banner bằng form-data (file ảnh 'image' hoặc 'file' là tùy chọn, không gửi sẽ giữ ảnh cũ).
     */
    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Banner updateMultipart(@PathVariable Long id, @Valid @ModelAttribute BannerRequest request) {
        return bannerService.update(id, request);
    }

    /**
     * Cập nhật banner bằng raw JSON.
     */
    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public Banner updateJson(@PathVariable Long id, @Valid @RequestBody BannerRequest request) {
        return bannerService.update(id, request);
    }

    @PatchMapping("/{id}/toggle-active")
    public Banner toggleActive(@PathVariable Long id) {
        return bannerService.toggleActive(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        bannerService.delete(id);
    }
}
