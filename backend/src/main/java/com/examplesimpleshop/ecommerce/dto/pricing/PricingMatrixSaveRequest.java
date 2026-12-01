package com.examplesimpleshop.ecommerce.dto.pricing;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Data
public class PricingMatrixSaveRequest {

    private List<MatrixCellItem> cells = new ArrayList<>();

    @Data
    public static class MatrixCellItem {
        @NotNull
        private Long packageId;

        @NotNull
        private Long featureId;

        private String valueText;

        private BigDecimal valueNumber;

        private Boolean isIncluded = false;

        private Integer sortOrder = 0;

        /**
         * Nếu true, xóa bản ghi liên kết khỏi bảng pricing_package_features
         */
        private Boolean remove = false;
    }
}
