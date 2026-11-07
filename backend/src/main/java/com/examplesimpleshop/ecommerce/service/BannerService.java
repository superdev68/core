package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.BannerRequest;
import com.examplesimpleshop.ecommerce.dto.PageResponse;
import com.examplesimpleshop.ecommerce.entity.Banner;
import com.examplesimpleshop.ecommerce.repository.BannerRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
public class BannerService {

    private final BannerRepository bannerRepository;
    private final FileStorageService fileStorageService;

    public BannerService(BannerRepository bannerRepository, FileStorageService fileStorageService) {
        this.bannerRepository = bannerRepository;
        this.fileStorageService = fileStorageService;
    }

    public List<Banner> getAll() {
        return bannerRepository.findAll();
    }

    public PageResponse<Banner> getAll(int page, int size, String title, String keyword, String sortBy, String sortDir) {
        // Chỉ cho phép sort theo các field an toàn
        String safeSortBy = "id";
        if ("title".equalsIgnoreCase(sortBy) || "description".equalsIgnoreCase(sortBy)) {
            safeSortBy = sortBy.toLowerCase();
        }

        Sort sort = "asc".equalsIgnoreCase(sortDir)
                ? Sort.by(safeSortBy).ascending()
                : Sort.by(safeSortBy).descending();

        Pageable pageable = PageRequest.of(Math.max(0, page), Math.max(1, size), sort);

        Page<Banner> bannerPage;
        boolean hasTitle = title != null && !title.trim().isEmpty();
        boolean hasKeyword = keyword != null && !keyword.trim().isEmpty();

        if (hasTitle) {
            bannerPage = bannerRepository.findByTitleContainingIgnoreCase(title.trim(), pageable);
        } else if (hasKeyword) {
            String trimmedKeyword = keyword.trim();
            bannerPage = bannerRepository.findByTitleContainingIgnoreCaseOrDescriptionContainingIgnoreCase(
                    trimmedKeyword, trimmedKeyword, pageable
            );
        } else {
            bannerPage = bannerRepository.findAll(pageable);
        }

        return PageResponse.from(bannerPage);
    }

    public Banner getById(Long id) {
        return bannerRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Banner not found with id: " + id));
    }

    public Banner create(BannerRequest request) {
        String title = request.getTitle().trim();
        if (bannerRepository.existsByTitleIgnoreCase(title)) {
            throw new IllegalArgumentException("Tiêu đề banner đã tồn tại.");
        }

        // Lưu ảnh vào public/images, nhận lại đường dẫn /images/xxx.jpg
        String imageUrl = fileStorageService.saveImage(request.getImage());

        Banner banner = new Banner();
        banner.setTitle(title);
        banner.setDescription(request.getDescription());
        banner.setImageUrl(imageUrl);

        try {
            return bannerRepository.save(banner);
        } catch (RuntimeException e) {
            // Lưu DB lỗi thì xoá ảnh vừa upload để không để lại file rác
            fileStorageService.deleteByUrl(imageUrl);
            throw e;
        }
    }


    /**
     * Cập nhật banner. Ảnh là tuỳ chọn: không gửi ảnh mới thì giữ ảnh cũ.
     */
    public Banner update(Long id, BannerRequest request) {
        Banner banner = getById(id);

        String title = request.getTitle().trim();
        if (bannerRepository.existsByTitleIgnoreCaseAndIdNot(title, id)) {
            throw new IllegalArgumentException("Tiêu đề banner đã tồn tại.");
        }

        banner.setTitle(title);
        banner.setDescription(request.getDescription());

        String oldImageUrl = banner.getImageUrl();
        String newImageUrl = null;
        MultipartFile image = request.getImage();
        if (image != null && !image.isEmpty()) {
            newImageUrl = fileStorageService.saveImage(image);
            banner.setImageUrl(newImageUrl);
        }

        Banner saved;
        try {
            saved = bannerRepository.save(banner);
        } catch (RuntimeException e) {
            // Lưu DB lỗi thì xoá ảnh mới vừa upload, giữ nguyên ảnh cũ
            fileStorageService.deleteByUrl(newImageUrl);
            throw e;
        }

        // Lưu thành công và có ảnh mới thì xoá ảnh cũ
        if (newImageUrl != null) {
            fileStorageService.deleteByUrl(oldImageUrl);
        }
        return saved;
    }
}

