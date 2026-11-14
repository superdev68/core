package com.examplesimpleshop.ecommerce.dto.response;

import org.springframework.data.domain.Page;

import java.util.List;

public record BaseListResponse<T>(
        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages
) {
    public static <T> BaseListResponse<T> of(Page<T> p) {
        return new BaseListResponse<>(p.getContent(), p.getNumber(), p.getSize(),
                p.getTotalElements(), p.getTotalPages());
    }
}