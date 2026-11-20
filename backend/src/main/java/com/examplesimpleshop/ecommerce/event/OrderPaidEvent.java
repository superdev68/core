package com.examplesimpleshop.ecommerce.event;

import java.math.BigDecimal;
import java.util.List;

public record OrderPaidEvent(
        Long orderCode,
        String customerName,
        String phone,
        String address,
        BigDecimal totalAmount,
        List<OrderCreatedEvent.Line> items) {
}