package com.examplesimpleshop.ecommerce.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Getter
@Setter
public class ProductRequest {

    @NotBlank(message = "Tên sản phẩm không được để trống")
    private String name;

    private String description;

    @NotNull(message = "Giá sản phẩm không được để trống")
    @DecimalMin(value = "0.0", message = "Giá sản phẩm phải lớn hơn hoặc bằng 0")
    private BigDecimal price;

    private BigDecimal discount;

    @NotNull(message = "Số lượng tồn kho không được để trống")
    @Min(value = 0, message = "Số lượng tồn kho phải lớn hơn hoặc bằng 0")
    private Integer stock;

    private String imageUrl;

    /**
     * File ảnh đại diện chính khi gửi qua form-data.
     * Chấp nhận key: image, file, hoặc imageFile.
     */
    @JsonIgnore
    private MultipartFile image;

    @JsonIgnore
    private MultipartFile file;

    @JsonIgnore
    private MultipartFile imageFile;

    private String slug;

    private Integer starRating;

    private Boolean isOffer;

    private BigDecimal irrPrice;

    private BigDecimal irrDiscount;

    private LocalDateTime registerDate;

    private Map<String, Object> details;

    /**
     * Chuỗi JSON mô tả details khi client gửi form-data.
     */
    private String detailsJson;

    @NotBlank(message = "ID danh mục không được để trống")
    private String categoryId;

    private Long brandId;

    /**
     * Danh sách file ảnh chi tiết (gallery) khi gửi qua form-data.
     * Chấp nhận key: galleryFiles, imageFiles, hoặc files.
     */
    @JsonIgnore
    private List<MultipartFile> galleryFiles;

    @JsonIgnore
    private List<MultipartFile> imageFiles;

    @JsonIgnore
    private List<MultipartFile> files;

    /**
     * Danh sách ảnh phụ / gallery (dạng object url + sortOrder khi gửi JSON).
     */
    private List<ProductImageDto> images;

    /**
     * Hỗ trợ gửi danh sách string URL đơn giản.
     */
    private List<String> imageUrls;

    public MultipartFile resolveUploadFile() {
        if (imageFile != null && !imageFile.isEmpty()) return imageFile;
        if (image != null && !image.isEmpty()) return image;
        if (file != null && !file.isEmpty()) return file;
        return null;
    }

    public List<MultipartFile> resolveGalleryFiles() {
        List<MultipartFile> result = new ArrayList<>();
        if (galleryFiles != null) {
            for (MultipartFile f : galleryFiles) {
                if (f != null && !f.isEmpty()) result.add(f);
            }
        }
        if (imageFiles != null) {
            for (MultipartFile f : imageFiles) {
                if (f != null && !f.isEmpty()) result.add(f);
            }
        }
        if (files != null) {
            for (MultipartFile f : files) {
                if (f != null && !f.isEmpty()) result.add(f);
            }
        }
        return result;
    }

    @Getter
    @Setter
    public static class ProductImageDto {
        private String id;
        private String url;
        private Integer sortOrder = 0;

        public ProductImageDto() {
        }

        public ProductImageDto(String url, Integer sortOrder) {
            this.url = url;
            this.sortOrder = sortOrder;
        }
    }
}
