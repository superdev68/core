package com.examplesimpleshop.ecommerce.util;

import org.springframework.data.jpa.domain.Specification;

import java.util.Arrays;
import java.util.Collection;
import jakarta.persistence.criteria.Predicate;

public final class FilterUtils {
    private FilterUtils() {}

    public static <E> Specification<E> isNull(String field) {
        return (root, q, cb) -> cb.isNull(root.get(field));
    }

    public static <E> Specification<E> notDeleted() {
        return isNull("deletedDate");
    }

    public static <E, V> Specification<E> eq(String field, V value) {
        return value == null ? null
                : (root, q, cb) -> cb.equal(root.get(field), value);
    }

    public static <E, V> Specification<E> in(String field, Collection<V> values) {
        return (values == null || values.isEmpty()) ? null
                : (root, q, cb) -> root.get(field).in(values);
    }

    public static <E> Specification<E> like(String field, String keyword) {
        return (keyword == null || keyword.isBlank()) ? null
                : (root, q, cb) -> cb.like(cb.lower(root.get(field)),
                "%" + keyword.toLowerCase() + "%");
    }

    public static <E, V extends Comparable<? super V>> Specification<E> between(
            String field, V from, V to) {
        if (from == null && to == null) return null;
        return (root, q, cb) -> {
            if (from != null && to != null) return cb.between(root.get(field), from, to);
            if (from != null) return cb.greaterThanOrEqualTo(root.get(field), from);
            return cb.lessThanOrEqualTo(root.get(field), to);
        };
    }

    public static <E> Specification<E> anyLike(String keyword, String... fields) {
        if (keyword == null || keyword.isBlank()) return null;
        String pattern = "%" + keyword.trim().toLowerCase() + "%";
        return (root, q, cb) -> {
            Predicate[] predicates = Arrays.stream(fields)
                    .map(f -> cb.like(cb.lower(root.get(f).as(String.class)), pattern))
                    .toArray(Predicate[]::new);
            return cb.or(predicates);
        };
    }

    @SafeVarargs
    public static <E> Specification<E> allOf(Specification<E>... specs) {
        return Specification.allOf(specs);
    }
}