package com.examplesimpleshop.ecommerce.dto.order;

import com.examplesimpleshop.ecommerce.dto.base.BaseListRequest;
import com.examplesimpleshop.ecommerce.entity.OrderStatus;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class ListOrdersRequest extends BaseListRequest {
    private List<String> emails;
    private List<OrderStatus> statuses;
    private String search;
}