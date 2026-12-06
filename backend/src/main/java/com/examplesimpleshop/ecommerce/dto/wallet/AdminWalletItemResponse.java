package com.examplesimpleshop.ecommerce.dto.wallet;

import java.time.LocalDateTime;

public record AdminWalletItemResponse(
        Long walletId,
        Long userId,
        String userName,
        String userEmail,
        Long balance,
        LocalDateTime modifiedDate
) {
}
