package com.examplesimpleshop.ecommerce.event;

import java.time.LocalDateTime;

public record WalletAdjustedEvent(
        Long userId,
        String userName,
        String userEmail,
        Long deltaAmount,
        Long balanceAfter,
        String description,
        LocalDateTime adjustedAt
) {
}
