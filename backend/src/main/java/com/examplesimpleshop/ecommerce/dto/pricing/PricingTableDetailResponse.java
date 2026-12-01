package com.examplesimpleshop.ecommerce.dto.pricing;

import com.examplesimpleshop.ecommerce.entity.FeatureValueType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PricingTableDetailResponse {
    private Long id;
    private Long categoryId;
    private String categoryName;
    private String categorySlug;
    private String title;
    private String subtitle;
    private String description;
    private String slug;
    private Integer status;
    private Integer sortOrder;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private List<PricingPackageResponse> packages;
    private List<FeatureGroupResponse> featureGroups;
    private List<MatrixCellResponse> matrix;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FeatureGroupResponse {
        private String groupName;
        private List<FeatureItemResponse> features;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FeatureItemResponse {
        private Long id;
        private String name;
        private String description;
        private String groupName;
        private FeatureValueType valueType;
        private Integer sortOrder;
        private Boolean isActive;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MatrixCellResponse {
        private Long id;
        private Long packageId;
        private Long featureId;
        private String valueText;
        private BigDecimal valueNumber;
        private Boolean isIncluded;
        private Integer sortOrder;
    }
}
