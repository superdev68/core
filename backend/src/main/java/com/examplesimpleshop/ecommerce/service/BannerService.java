package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.BannerRequest;
import com.examplesimpleshop.ecommerce.entity.Banner;
import com.examplesimpleshop.ecommerce.repository.BannerRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class BannerService {

    private static final List<String> ALLOWED_EXTENSIONS = Arrays.asList(".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg");

    @Value("${app.upload.dir:public/images}")
    private String uploadDir;

    @Value("${app.base-url}")
    private String baseUrl;

    private final BannerRepository bannerRepository;

    public BannerService(BannerRepository bannerRepository) {
        this.bannerRepository = bannerRepository;
    }

    public List<Banner> getAll(Boolean activeOnly) {
        if (Boolean.TRUE.equals(activeOnly)) {
            return bannerRepository.findByActiveTrueAndDeletedDateIsNullOrderByDisplayOrderAscIdAsc();
        }
        return bannerRepository.findAllByDeletedDateIsNullOrderByDisplayOrderAscIdAsc();
    }

    public Banner getById(Long id) {
        return bannerRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Banner not found with id: " + id));
    }

    public Map<String, Object> uploadImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng chọn file ảnh để tải lên.");
        }

        String originalFilename = file.getOriginalFilename();
        String extension = "";
        if (originalFilename != null && originalFilename.contains(".")) {
            extension = originalFilename.substring(originalFilename.lastIndexOf(".")).toLowerCase();
        }

        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException("Định dạng file không hợp lệ. Chỉ chấp nhận JPG, JPEG, PNG, GIF, WEBP, SVG.");
        }

        try {
            Path targetDir = Paths.get(uploadDir).toAbsolutePath().normalize();
            if (!Files.exists(targetDir)) {
                Files.createDirectories(targetDir);
            }

            String newFilename = UUID.randomUUID().toString() + extension;
            Path targetFile = targetDir.resolve(newFilename);

            Files.copy(file.getInputStream(), targetFile, StandardCopyOption.REPLACE_EXISTING);

            String fileUrl = baseUrl + "/images/" + newFilename;

            Map<String, Object> response = new HashMap<>();
            response.put("url", fileUrl);
            response.put("fileName", newFilename);
            response.put("folder", "banners");
            return response;
        } catch (IOException e) {
            throw new IllegalArgumentException("Lỗi khi lưu file ảnh banner: " + e.getMessage());
        }
    }

    /**
     * Tự động chuẩn hóa URL ảnh. Nếu người dùng gửi Base64 Data URL,
     * tự động decode và lưu thành file vật lý trong thư mục upload.
     */
    public String processImageUrl(String rawImageUrl) {
        if (rawImageUrl == null || rawImageUrl.isBlank()) {
            return "";
        }
        String trimmed = rawImageUrl.trim();
        if (trimmed.startsWith("data:image/")) {
            try {
                int commaIndex = trimmed.indexOf(",");
                if (commaIndex == -1) {
                    return trimmed;
                }
                String metadata = trimmed.substring(0, commaIndex);
                String base64Data = trimmed.substring(commaIndex + 1);

                String extension = ".png";
                if (metadata.contains("image/jpeg") || metadata.contains("image/jpg")) {
                    extension = ".jpg";
                } else if (metadata.contains("image/webp")) {
                    extension = ".webp";
                } else if (metadata.contains("image/gif")) {
                    extension = ".gif";
                } else if (metadata.contains("image/svg+xml")) {
                    extension = ".svg";
                }

                byte[] imageBytes = Base64.getDecoder().decode(base64Data);

                Path targetDir = Paths.get(uploadDir).toAbsolutePath().normalize();
                if (!Files.exists(targetDir)) {
                    Files.createDirectories(targetDir);
                }

                String newFilename = UUID.randomUUID().toString() + extension;
                Path targetFile = targetDir.resolve(newFilename);
                Files.write(targetFile, imageBytes);

                return baseUrl + "/images/" + newFilename;
            } catch (Exception e) {
                return trimmed;
            }
        }
        return trimmed;
    }

    public Banner create(BannerRequest request) {
        String trimmedTitle = request.getTitle().trim();

        String finalImageUrl;
        MultipartFile uploadFile = request.resolveUploadFile();
        if (uploadFile != null && !uploadFile.isEmpty()) {
            Map<String, Object> uploaded = uploadImage(uploadFile);
            finalImageUrl = (String) uploaded.get("url");
        } else if (request.getImageUrl() != null && !request.getImageUrl().isBlank()) {
            finalImageUrl = processImageUrl(request.getImageUrl());
        } else {
            throw new IllegalArgumentException("Vui lòng chọn file ảnh (trường 'image' hoặc 'file') hoặc nhập đường dẫn ảnh.");
        }

        String linkUrl = (request.getLinkUrl() != null && !request.getLinkUrl().isBlank())
                ? request.getLinkUrl().trim()
                : "/";

        Banner banner = new Banner(
                trimmedTitle,
                request.getDescription(),
                finalImageUrl,
                linkUrl,
                request.getActive() != null ? request.getActive() : true,
                request.getDisplayOrder() != null ? request.getDisplayOrder() : 0
        );
        return bannerRepository.save(banner);
    }

    public Banner update(Long id, BannerRequest request) {
        Banner banner = getById(id);
        banner.setTitle(request.getTitle().trim());

        MultipartFile uploadFile = request.resolveUploadFile();
        if (uploadFile != null && !uploadFile.isEmpty()) {
            Map<String, Object> uploaded = uploadImage(uploadFile);
            banner.setImageUrl((String) uploaded.get("url"));
        } else if (request.getImageUrl() != null && !request.getImageUrl().isBlank()) {
            banner.setImageUrl(processImageUrl(request.getImageUrl()));
        }

        if (request.getDescription() != null) {
            banner.setDescription(request.getDescription());
        }
        if (request.getLinkUrl() != null) {
            banner.setLinkUrl(request.getLinkUrl().isBlank() ? "/" : request.getLinkUrl().trim());
        }
        if (request.getActive() != null) {
            banner.setActive(request.getActive());
        }
        if (request.getDisplayOrder() != null) {
            banner.setDisplayOrder(request.getDisplayOrder());
        }
        return bannerRepository.save(banner);
    }

    public Banner toggleActive(Long id) {
        Banner banner = getById(id);
        banner.setActive(!Boolean.TRUE.equals(banner.getActive()));
        return bannerRepository.save(banner);
    }

    public void delete(Long id) {
        Banner banner = getById(id);
        banner.setDeletedDate(LocalDateTime.now());
        bannerRepository.save(banner);
    }
}
