package com.examplesimpleshop.ecommerce.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDateTime;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record CategoryListV2Response(
        String query,
        List<CategoryV2Response> result,
        List<String> syncTags,
        long ms
) {
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record CategoryV2Response(
            @JsonProperty("_id") String id,
            @JsonProperty("_type") String type,
            @JsonProperty("_rev") String rev,
            @JsonProperty("_createdAt") @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss'Z'", timezone = "UTC") LocalDateTime createdAt,
            @JsonProperty("_updatedAt") @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss'Z'", timezone = "UTC") LocalDateTime updatedAt,
            String title,
            String description,
            String link,
            String icon,
            SlugV2 slug,
            List<ParentRefV2> parents
    ) {
        public record SlugV2(
                @JsonProperty("_type") String type,
                String current
        ) {}

        public record ParentRefV2(
                @JsonProperty("_key") String key,
                @JsonProperty("_ref") String ref,
                @JsonProperty("_type") String type
        ) {}
    }
}
