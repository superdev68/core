package com.examplesimpleshop.ecommerce.event;

import java.time.LocalDateTime;

public record WalletTopupCreatedEvent(
        String code,
        Long orderCode,
        Long userId,
        String userName,
        String userEmail,
        Long amountVnd,
        LocalDateTime expiredDate,
        LocalDateTime createdAt
) {
}
