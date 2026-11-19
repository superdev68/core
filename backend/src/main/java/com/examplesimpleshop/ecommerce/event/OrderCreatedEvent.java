package com.examplesimpleshop.ecommerce.event;

import java.math.BigDecimal;
import java.util.List;

public record OrderCreatedEvent(
        Long orderCode,
        String customerName,
        String phone,
        String address,
        BigDecimal totalAmount,
        String checkoutUrl,
        List<Line> items) {

    public record Line(String productName, int quantity, BigDecimal price) {}
}