package com.examplesimpleshop.ecommerce.dto.template;

import com.examplesimpleshop.ecommerce.entity.TemplateStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
public class TemplateRequest {

    @NotNull(message = "Vui lòng chọn tác giả (Creator).")
    private Long creatorId;

    @NotBlank(message = "Vui lòng chọn danh mục (Category).")
    private String categoryId;

    @NotBlank(message = "Tiêu đề template không được để trống.")
    @Size(max = 200)
    private String title;

    @Size(max = 200)
    private String slug;

    @Size(max = 500)
    private String summary;

    private String description;

    @NotBlank(message = "Ảnh bìa (coverUrl) không được để trống.")
    @Size(max = 500)
    private String coverUrl;

    @Size(max = 500)
    private String previewUrl;

    @NotBlank(message = "Đường dẫn nguồn (sourceUrl) không được để trống.")
    @Size(max = 500)
    private String sourceUrl;

    @DecimalMin(value = "0.0", message = "Giá phải >= 0.")
    private BigDecimal price = BigDecimal.ZERO;

    @Size(max = 3)
    private String currency = "USD";

    private TemplateStatus status = TemplateStatus.draft;

    private Boolean isFeatured = false;

    private LocalDateTime publishedDate;

    private List<TemplateImageRequest> images;

    private List<Long> tagIds;
}
