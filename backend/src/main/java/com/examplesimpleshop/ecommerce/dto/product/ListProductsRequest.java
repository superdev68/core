package com.examplesimpleshop.ecommerce.dto.product;

import com.examplesimpleshop.ecommerce.dto.base.BaseListRequest;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

@Getter
@Setter
public class ListProductsRequest extends BaseListRequest {
    private String keyword;
    private String categoryId;
    private Long brandId;
    private Boolean isOffer;
    private String sortBy;
    private String sortDir;

    @Override
    public Pageable toPageable() {
        int safePage = Math.max(getPage(), 0);
        int safeSize = getSize() <= 0 ? 10 : getSize();
        Sort.Direction direction = "ASC".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        String property = (sortBy != null && !sortBy.isBlank()) ? sortBy.trim() : "modifiedDate";
        return PageRequest.of(safePage, safeSize, Sort.by(direction, property));
    }
}
