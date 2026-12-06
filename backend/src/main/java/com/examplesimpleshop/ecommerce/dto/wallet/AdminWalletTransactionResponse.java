package com.examplesimpleshop.ecommerce.dto.wallet;

import com.examplesimpleshop.ecommerce.entity.WalletTransaction;
import com.examplesimpleshop.ecommerce.entity.WalletTransactionType;

import java.time.LocalDateTime;

public record AdminWalletTransactionResponse(
        Long id,
        LocalDateTime createdDate,
        Long userId,
        String userName,
        String userEmail,
        WalletTransactionType type,
        Long amount,
        Long balanceAfter,
        String refType,
        Long refId,
        String refCode,
        String description
) {
    public static AdminWalletTransactionResponse of(WalletTransaction tx, String userName, String userEmail) {
        return new AdminWalletTransactionResponse(
                tx.getId(),
                tx.getCreatedDate(),
                tx.getUserId(),
                userName,
                userEmail,
                tx.getType(),
                tx.getAmount(),
                tx.getBalanceAfter(),
                tx.getRefType(),
                tx.getRefId(),
                tx.getRefCode(),
                tx.getDescription()
        );
    }
}
