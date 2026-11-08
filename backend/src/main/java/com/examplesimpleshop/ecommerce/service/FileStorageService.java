package com.examplesimpleshop.ecommerce.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/**
 * Lưu file ảnh vào thư mục public/images và trả về đường dẫn public (/images/...).
 */
@Service
public class FileStorageService {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "gif", "webp");

    private final Path imageDir;
    private final String publicPrefix;

    public FileStorageService(@Value("${app.upload.image-dir:public/images}") String imageDir,
                              @Value("${app.upload.public-prefix:/images}") String publicPrefix) {
        this.imageDir = Paths.get(imageDir).toAbsolutePath().normalize();
        this.publicPrefix = publicPrefix;
        try {
            Files.createDirectories(this.imageDir);
        } catch (IOException e) {
            throw new UncheckedIOException("Không thể tạo thư mục lưu ảnh: " + this.imageDir, e);
        }
    }

    /**
     * Lưu ảnh và trả về URL public, ví dụ: /images/3f2a...c1.jpg
     */
    public String saveImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng chọn file ảnh.");
        }

        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            throw new IllegalArgumentException("File tải lên phải là ảnh.");
        }

        String originalName = StringUtils.cleanPath(file.getOriginalFilename() == null ? "" : file.getOriginalFilename());
        String extension = StringUtils.getFilenameExtension(originalName);
        if (extension == null || !ALLOWED_EXTENSIONS.contains(extension.toLowerCase(Locale.ROOT))) {
            throw new IllegalArgumentException("Chỉ chấp nhận ảnh: " + ALLOWED_EXTENSIONS);
        }

        // Đặt tên ngẫu nhiên để tránh trùng file và tránh path traversal
        String fileName = UUID.randomUUID() + "." + extension.toLowerCase(Locale.ROOT);
        Path target = imageDir.resolve(fileName).normalize();
        if (!target.getParent().equals(imageDir)) {
            throw new IllegalArgumentException("Tên file không hợp lệ.");
        }

        try (InputStream in = file.getInputStream()) {
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new UncheckedIOException("Lưu ảnh thất bại.", e);
        }

        return publicPrefix + "/" + fileName;
    }

    /**
     * Xoá file ảnh theo URL public (dùng khi rollback hoặc xoá banner).
     */
    public void deleteByUrl(String imageUrl) {
        if (imageUrl == null || !imageUrl.startsWith(publicPrefix + "/")) {
            return;
        }
        String fileName = imageUrl.substring(publicPrefix.length() + 1);
        Path target = imageDir.resolve(fileName).normalize();
        if (!target.getParent().equals(imageDir)) {
            return;
        }
        try {
            Files.deleteIfExists(target);
        } catch (IOException ignored) {
            // bỏ qua lỗi xoá file
        }
    }

    public Path getImageDir() {
        return imageDir;
    }
}

