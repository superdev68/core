package com.examplesimpleshop.ecommerce.dto.wallet;

public record WalletBalanceResponse(
        Long userId,
        Long balance
) {
}
