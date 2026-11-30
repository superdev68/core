package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.BrandRequest;
import com.examplesimpleshop.ecommerce.entity.Brand;
import com.examplesimpleshop.ecommerce.repository.BrandRepository;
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
public class BrandService {

    private static final List<String> ALLOWED_EXTENSIONS = Arrays.asList(".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg");

    @Value("${app.upload.dir:public/images}")
    private String uploadDir;

    @Value("${app.base-url}")
    private String baseUrl;

    private final BrandRepository brandRepository;

    public BrandService(BrandRepository brandRepository) {
        this.brandRepository = brandRepository;
    }

    public List<Brand> getAll(Boolean activeOnly) {
        if (Boolean.TRUE.equals(activeOnly)) {
            return brandRepository.findByActiveTrueAndDeletedDateIsNullOrderByDisplayOrderAscIdAsc();
        }
        return brandRepository.findAllByDeletedDateIsNullOrderByDisplayOrderAscIdAsc();
    }

    public Brand getById(Long id) {
        return brandRepository.findByIdAndDeletedDateIsNull(id)
                .orElseThrow(() -> new IllegalArgumentException("Brand not found with id: " + id));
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
            response.put("folder", "brands");
            return response;
        } catch (IOException e) {
            throw new IllegalArgumentException("Lỗi khi lưu file logo thương hiệu: " + e.getMessage());
        }
    }

    /**
     * Tự động chuẩn hóa URL ảnh. Nếu người dùng gửi Base64 Data URL,
     * tự động decode và lưu thành file vật lý trong thư mục uploads/brands.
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
                // Nếu không decode được, trả về nguyên bản
                return trimmed;
            }
        }
        return trimmed;
    }

    public Brand create(BrandRequest request) {
        String trimmedName = request.getName().trim();
        if (brandRepository.existsByNameIgnoreCaseAndDeletedDateIsNull(trimmedName)) {
            throw new IllegalArgumentException("Brand name already exists.");
        }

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

        Brand brand = new Brand(
                trimmedName,
                finalImageUrl,
                request.getDescription(),
                request.getActive() != null ? request.getActive() : true,
                request.getDisplayOrder() != null ? request.getDisplayOrder() : 0
        );
        return brandRepository.save(brand);
    }

    public Brand update(Long id, BrandRequest request) {
        Brand brand = getById(id);
        String trimmedName = request.getName().trim();
        if (brandRepository.existsByNameIgnoreCaseAndIdNotAndDeletedDateIsNull(trimmedName, id)) {
            throw new IllegalArgumentException("Brand name already exists.");
        }
        brand.setName(trimmedName);

        MultipartFile uploadFile = request.resolveUploadFile();
        if (uploadFile != null && !uploadFile.isEmpty()) {
            Map<String, Object> uploaded = uploadImage(uploadFile);
            brand.setImageUrl((String) uploaded.get("url"));
        } else if (request.getImageUrl() != null && !request.getImageUrl().isBlank()) {
            brand.setImageUrl(processImageUrl(request.getImageUrl()));
        }

        if (request.getDescription() != null) {
            brand.setDescription(request.getDescription());
        }
        if (request.getActive() != null) {
            brand.setActive(request.getActive());
        }
        if (request.getDisplayOrder() != null) {
            brand.setDisplayOrder(request.getDisplayOrder());
        }
        return brandRepository.save(brand);
    }

    public Brand toggleActive(Long id) {
        Brand brand = getById(id);
        brand.setActive(!Boolean.TRUE.equals(brand.getActive()));
        return brandRepository.save(brand);
    }

    public void delete(Long id) {
        Brand brand = getById(id);
        brand.setDeletedDate(LocalDateTime.now());
        brandRepository.save(brand);
    }
}
