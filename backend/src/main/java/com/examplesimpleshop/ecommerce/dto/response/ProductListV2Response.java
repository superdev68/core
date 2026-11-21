package com.examplesimpleshop.ecommerce.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public record ProductListV2Response(List<ProductV2Response> result, long ms) {
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ProductV2Response(
            @JsonProperty("_id") String id,
            @JsonProperty("_type") String type,
            @JsonProperty("_createdAt") LocalDateTime createdAt,
            @JsonProperty("_updatedAt") LocalDateTime updatedAt,
            String name,
            String brand,
            List<String> category,
            Map<String, Object> details,
            BigDecimal price,
            BigDecimal discount,
            Boolean isOffer,
            @JsonProperty("irrprice") BigDecimal irrPrice,
            @JsonProperty("irrdiscount") BigDecimal irrDiscount,
            String imageUrl,
            List<ImageV2> image,
            SlugV2 slug,
            Integer starRating,
            LocalDateTime registerDate
    ) {
        public record SlugV2(@JsonProperty("_type") String type, String current) {}

        public record ImageV2(
                @JsonProperty("_key") String key,
                @JsonProperty("_type") String type,
                AssetV2 asset) {}

        public record AssetV2(
                @JsonProperty("_ref") String ref,
                @JsonProperty("_type") String type) {}
    }
}