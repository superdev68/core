package com.examplesimpleshop.ecommerce.mapper;

import com.examplesimpleshop.ecommerce.dto.response.ProductListV2Response;
import com.examplesimpleshop.ecommerce.entity.CategoryAttribute;
import com.examplesimpleshop.ecommerce.entity.Product;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class ProductV2Mapper {
    public ProductListV2Response.ProductV2Response toResponse(Product p, CategoryContext ctx) {
        String categoryId = p.getCategory().getId();

        List<String> categories = new ArrayList<>(
                ctx.chain(categoryId).stream().map(c -> c.getName().toLowerCase()).toList());
        String brandName = p.getBrand() != null ? p.getBrand().getName() : null;
        if (brandName != null) categories.add(brandName.toLowerCase());

        List<ProductListV2Response.ProductV2Response.ImageV2> images = p.getImages().stream()
                .map(i -> new ProductListV2Response.ProductV2Response.ImageV2(i.getId(), "image", new ProductListV2Response.ProductV2Response.AssetV2(i.getUrl(), "reference")))
                .toList();

        return new ProductListV2Response.ProductV2Response(
                p.getId(), "product",
                p.getCreatedDate(), p.getModifiedDate(),
                p.getName(), brandName, categories,
                buildDetails(p.getDetails(), ctx.schema(categoryId)),
                p.getPrice(), p.getDiscount(), p.getIsOffer(),
                p.getIrrPrice(), p.getIrrDiscount(),
                images,
                p.getSlug() != null ? new ProductListV2Response.ProductV2Response.SlugV2("slug", p.getSlug()) : null,
                p.getStarRating(), p.getRegisterDate());
    }

    private Map<String, Object> buildDetails(Map<String, Object> raw, List<CategoryAttribute> schema) {
        if (raw == null || raw.isEmpty()) return Map.of();
        Map<String, Object> out = new LinkedHashMap<>();
        for (CategoryAttribute a : schema) {
            Object v = raw.get(a.getAttrKey());
            if (v == null || (v instanceof String s && s.isBlank())) continue;
            out.put(a.getAttrKey(), withUnit(v, a));
        }
        return out;
    }

    private Object withUnit(Object v, CategoryAttribute a) {
        boolean hasUnit = a.getUnit() != null && !a.getUnit().isBlank();
        if (hasUnit && (v instanceof Number || v instanceof String)) return v + " " + a.getUnit();
        return v;
    }
}