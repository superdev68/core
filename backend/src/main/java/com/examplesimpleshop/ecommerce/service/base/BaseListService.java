package com.examplesimpleshop.ecommerce.service.base;

import com.examplesimpleshop.ecommerce.dto.base.BaseListRequest;
import com.examplesimpleshop.ecommerce.dto.response.BaseListResponse;
import com.examplesimpleshop.ecommerce.util.FilterUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.function.Function;

public abstract class BaseListService<E, R extends BaseListRequest> {
    protected abstract JpaSpecificationExecutor<E> executor();

    protected abstract Specification<E> buildSpecification(R request);

    public Page<E> list(R request) {
        Pageable pageable = request.toPageable();
        Specification<E> spec = FilterUtils.allOf(
                FilterUtils.notDeleted(),
                buildSpecification(request)
        );
        return executor().findAll(spec, pageable);
    }

    public <D> BaseListResponse<D> list(R request, Function<E, D> mapper) {
        return BaseListResponse.of(list(request).map(mapper));
    }
}