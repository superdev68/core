package com.examplesimpleshop.ecommerce.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import org.springframework.web.multipart.MultipartFile;

@Getter
@Setter
public class BrandRequest {

    @NotBlank(message = "Brand name is required")
    private String name;

    /**
     * Đường dẫn ảnh (dùng khi chọn logo có sẵn hoặc truyền link URL).
     * Không bắt buộc nếu đã gửi file ảnh qua trường 'image' hoặc 'file'.
     */
    private String imageUrl;

    /**
     * File ảnh tải lên từ form-data (chấp nhận key là 'image' hoặc 'file').
     */
    private MultipartFile image;

    private MultipartFile file;

    private String description;

    private Boolean active = true;

    private Integer displayOrder = 0;

    public MultipartFile resolveUploadFile() {
        if (image != null && !image.isEmpty()) {
            return image;
        }
        if (file != null && !file.isEmpty()) {
            return file;
        }
        return null;
    }
}
