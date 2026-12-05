package com.examplesimpleshop.ecommerce.event;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TemplateOrderCreatedEvent(
        Long orderId,
        Long templateId,
        String templateTitle,
        String templateSlug,
        BigDecimal price,
        String currency,
        String customerName,
        String phone,
        String email,
        String note,
        LocalDateTime createdAt
) {}
