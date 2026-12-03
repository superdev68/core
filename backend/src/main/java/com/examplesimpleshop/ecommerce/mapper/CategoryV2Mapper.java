package com.examplesimpleshop.ecommerce.mapper;

import com.examplesimpleshop.ecommerce.dto.response.CategoryListV2Response.CategoryV2Response;
import com.examplesimpleshop.ecommerce.entity.Category;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

@Component
public class CategoryV2Mapper {

    private static final Pattern DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");
    private static final Pattern NON_ALPHANUMERIC = Pattern.compile("[^a-z0-9]+");
    private static final Pattern STRIP_HYPHENS = Pattern.compile("^-+|-+$");

    public CategoryV2Response toResponse(Category category) {
        if (category == null) {
            return null;
        }

        String id = category.getId();
        String title = category.getName() != null ? category.getName() : "";
        String slugCurrent = toSlug(title);

        LocalDateTime createdAt = category.getCreatedDate() != null
                ? category.getCreatedDate()
                : LocalDateTime.now();
        LocalDateTime updatedAt = category.getModifiedDate() != null
                ? category.getModifiedDate()
                : createdAt;

        String rev = generateRev(category);

        List<CategoryV2Response.ParentRefV2> parents = buildParents(category);

        return new CategoryV2Response(
                id,
                "category",
                rev,
                createdAt,
                updatedAt,
                title,
                category.getDescription(),
                category.getLink(),
                category.getIcon(),
                new CategoryV2Response.SlugV2("slug", slugCurrent),
                parents
        );
    }

    private List<CategoryV2Response.ParentRefV2> buildParents(Category category) {
        if (category.getParentId() != null && !category.getParentId().isBlank()) {
            String key = generateKey((category.getId() != null ? category.getId() : "") + ":" + category.getParentId());
            return List.of(new CategoryV2Response.ParentRefV2(key, category.getParentId(), "reference"));
        }
        return Collections.emptyList();
    }

    public String toSlug(String input) {
        if (input == null || input.isBlank()) {
            return "";
        }
        String normalized = Normalizer.normalize(input, Normalizer.Form.NFD);
        String noAccent = DIACRITICS.matcher(normalized).replaceAll("")
                .replace("đ", "d").replace("Đ", "D");
        return STRIP_HYPHENS.matcher(
                NON_ALPHANUMERIC.matcher(noAccent.toLowerCase(Locale.ROOT)).replaceAll("-")
        ).replaceAll("");
    }

    private String generateRev(Category c) {
        String seed = (c.getId() != null ? c.getId() : "") + ":" + (c.getModifiedDate() != null ? c.getModifiedDate() : "");
        return generateKey(seed);
    }

    private String generateKey(String seed) {
        try {
            MessageDigest md = MessageDigest.getInstance("MD5");
            byte[] digest = md.digest(seed.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 6; i++) {
                sb.append(String.format("%02x", digest[i]));
            }
            return sb.toString();
        } catch (Exception e) {
            return UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        }
    }
}
