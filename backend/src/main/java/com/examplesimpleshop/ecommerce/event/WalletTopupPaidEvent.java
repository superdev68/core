package com.examplesimpleshop.ecommerce.event;

import java.time.LocalDateTime;

public record WalletTopupPaidEvent(
        String code,
        Long orderCode,
        Long userId,
        String userName,
        String userEmail,
        Long receivedAmountVnd,
        Long balanceAfter,
        String payosReference,
        LocalDateTime paidAt
) {
}
