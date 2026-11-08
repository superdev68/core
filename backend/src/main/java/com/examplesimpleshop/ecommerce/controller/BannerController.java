package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.dto.ApiResponse;
import com.examplesimpleshop.ecommerce.dto.BannerRequest;
import com.examplesimpleshop.ecommerce.dto.PageResponse;
import com.examplesimpleshop.ecommerce.entity.Banner;
import com.examplesimpleshop.ecommerce.service.BannerService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping({"/api/banners", "/api/banner"})
public class BannerController {

    private final BannerService bannerService;

    public BannerController(BannerService bannerService) {
        this.bannerService = bannerService;
    }

    /**
     * Tạo banner: gửi multipart/form-data gồm các field: title, description, image (file).
     */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<Banner> create(@Valid @ModelAttribute BannerRequest request) {
        Banner banner = bannerService.create(request);
        return ApiResponse.success("Tạo banner thành công", banner);
    }

    @GetMapping
    public ApiResponse<PageResponse<Banner>> getAll(
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            @RequestParam(name = "keyword", required = false) String keyword,
            @RequestParam(name = "title", required = false) String title,
            @RequestParam(name = "sortBy", defaultValue = "id") String sortBy,
            @RequestParam(name = "sortDir", defaultValue = "desc") String sortDir
    ) {
        PageResponse<Banner> banners = bannerService.getAll(page, size, title, keyword, sortBy, sortDir);
        return ApiResponse.success("Lấy danh sách banner thành công", banners);
    }

    @GetMapping("/{id}")
    public ApiResponse<Banner> getById(@PathVariable Long id) {
       Banner banner = bannerService.getById(id);
         return ApiResponse.success("Lấy banner thành công", banner);
    }

    /**
     * Cập nhật banner: multipart/form-data gồm title, description, image (tuỳ chọn).
     * Không gửi image thì giữ ảnh cũ.
     */
    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<Banner> update(@PathVariable Long id, @Valid @ModelAttribute BannerRequest request) {
        Banner banner = bannerService.update(id, request);
        return ApiResponse.success("Cập nhật banner thành công", banner);
    }
}

