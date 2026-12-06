package com.examplesimpleshop.ecommerce.dto.wallet;

public record AdminWalletSummaryResponse(
        long totalWallets,
        long totalBalance,
        long paidTopupsCount,
        long totalTopupPaidVnd,
        long pendingTopupsCount
) {
}
