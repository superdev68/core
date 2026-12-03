package com.examplesimpleshop.ecommerce.controller;

import com.examplesimpleshop.ecommerce.service.ProductService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.*;

@RestController
@RequestMapping("/api/upload")
public class FileUploadController {

    @Value("${app.upload.dir:public/images}")
    private String uploadDir;

    private static final List<String> ALLOWED_EXTENSIONS = Arrays.asList(".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg");

    private final ProductService productService;

    public FileUploadController(ProductService productService) {
        this.productService = productService;
    }

    @PostMapping("/from-url")
    public ResponseEntity<Map<String, Object>> uploadImageFromUrl(
            @RequestBody Map<String, String> body,
            @RequestParam(value = "folder", defaultValue = "products") String folder) {

        String url = body != null ? body.get("url") : null;
        if (url == null || url.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Đường dẫn ảnh (URL) không được để trống."));
        }

        try {
            String savedUrl = productService.downloadAndSaveImageFromUrl(url.trim(), folder);
            if (savedUrl == null || savedUrl.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Không thể tải ảnh từ đường dẫn này."));
            }

            Map<String, Object> response = new HashMap<>();
            response.put("url", savedUrl);
            response.put("originalUrl", url);
            response.put("folder", folder);

            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Lỗi khi tải ảnh từ link: " + e.getMessage()));
        }
    }

    @PostMapping("/image")
    public ResponseEntity<Map<String, Object>> uploadImage(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "folder", defaultValue = "products") String folder,
            HttpServletRequest request) {

        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Vui lòng chọn file cần tải lên."));
        }

        String originalFilename = file.getOriginalFilename();
        String extension = "";
        if (originalFilename != null && originalFilename.contains(".")) {
            extension = originalFilename.substring(originalFilename.lastIndexOf(".")).toLowerCase();
        }

        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Định dạng file không hợp lệ. Chỉ chấp nhận JPG, JPEG, PNG, GIF, WEBP, SVG."));
        }

        try {
            // Chuẩn hóa tên thư mục con an toàn
            String safeFolder = folder.replaceAll("[^a-zA-Z0-9_-]", "");
            Path targetDir = Paths.get(uploadDir, safeFolder).toAbsolutePath().normalize();

            if (!Files.exists(targetDir)) {
                Files.createDirectories(targetDir);
            }

            String newFilename = UUID.randomUUID().toString() + extension;
            Path targetFile = targetDir.resolve(newFilename);

            Files.copy(file.getInputStream(), targetFile, StandardCopyOption.REPLACE_EXISTING);

            // Xây dựng URL công khai trả về cho client từ thư mục public/images
            String fileUrl = "/images/" + safeFolder + "/" + newFilename;

            Map<String, Object> response = new HashMap<>();
            response.put("url", fileUrl);
            response.put("fileName", newFilename);
            response.put("folder", safeFolder);

            return ResponseEntity.status(HttpStatus.CREATED).body(response);

        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "Lỗi khi lưu file: " + e.getMessage()));
        }
    }
}
