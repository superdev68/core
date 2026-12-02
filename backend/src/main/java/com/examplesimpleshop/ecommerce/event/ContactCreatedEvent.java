package com.examplesimpleshop.ecommerce.event;

import java.time.LocalDateTime;
import java.util.List;

public record ContactCreatedEvent(
        Long contactId,
        String name,
        String email,
        String phone,
        String message,
        LocalDateTime createdAt,
        String companyName,
        List<String> services) {}