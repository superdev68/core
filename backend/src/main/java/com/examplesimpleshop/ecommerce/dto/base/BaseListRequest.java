package com.examplesimpleshop.ecommerce.dto.base;

import lombok.Getter;
import lombok.Setter;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

@Getter
@Setter
public class BaseListRequest {
    private int page = 0;
    private int size = 10;

    public Pageable toPageable() {
        int safePage = Math.max(page, 0);
        int safeSize = size <= 0 ? 10 : size;
        return PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "modifiedDate"));
    }
}