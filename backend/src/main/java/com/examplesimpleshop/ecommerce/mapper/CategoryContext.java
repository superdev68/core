package com.examplesimpleshop.ecommerce.mapper;

import com.examplesimpleshop.ecommerce.entity.Category;
import com.examplesimpleshop.ecommerce.entity.CategoryAttribute;

import java.util.*;

public class CategoryContext {
    private final Map<String, Category> categories = new HashMap<>();
    private final Map<String, List<CategoryAttribute>> attrsByCategory = new HashMap<>();
    private final Map<String, List<Category>> chainCache = new HashMap<>();
    private final Map<String, List<CategoryAttribute>> schemaCache = new HashMap<>();

    public CategoryContext(List<Category> allCategories, List<CategoryAttribute> allAttributes) {
        allCategories.forEach(c -> categories.put(c.getId(), c));
        // allAttributes đã sort theo sortOrder nên thứ tự trong từng nhóm được giữ nguyên
        allAttributes.forEach(a ->
                attrsByCategory.computeIfAbsent(a.getCategory().getId(), k -> new ArrayList<>()).add(a));
    }

    /** root -> leaf */
    public List<Category> chain(String categoryId) {
        return chainCache.computeIfAbsent(categoryId, id -> {
            LinkedList<Category> chain = new LinkedList<>();
            Set<String> visited = new HashSet<>();
            Category cur = categories.get(id);
            while (cur != null && visited.add(cur.getId())) {
                chain.addFirst(cur);
                cur = cur.getParentId() == null ? null : categories.get(cur.getParentId());
            }
            return chain;
        });
    }

    /** attribute của cha trước, con sau; con ghi đè cha khi trùng attrKey; sort theo sortOrder */
    public List<CategoryAttribute> schema(String categoryId) {
        return schemaCache.computeIfAbsent(categoryId, id -> {
            Map<String, CategoryAttribute> byKey = new LinkedHashMap<>();
            for (Category c : chain(id))
                for (CategoryAttribute a : attrsByCategory.getOrDefault(c.getId(), List.of()))
                    byKey.put(a.getAttrKey(), a);
            return byKey.values().stream()
                    .sorted(Comparator.comparing(CategoryAttribute::getSortOrder)).toList();
        });
    }
}