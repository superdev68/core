package com.examplesimpleshop.ecommerce.event;

import java.time.LocalDateTime;

public record ContactCreatedEvent(
        Long contactId,
        String name,
        String email,
        String phone,
        String message,
        LocalDateTime createdAt) {}