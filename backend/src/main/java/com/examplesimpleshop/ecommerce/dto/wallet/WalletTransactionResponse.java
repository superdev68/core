package com.examplesimpleshop.ecommerce.dto.wallet;

import com.examplesimpleshop.ecommerce.entity.WalletTransaction;
import com.examplesimpleshop.ecommerce.entity.WalletTransactionType;

import java.time.LocalDateTime;

public record WalletTransactionResponse(
        Long id,
        LocalDateTime createdDate,
        WalletTransactionType type,
        Long amount,
        Long balanceAfter,
        String refType,
        Long refId,
        String refCode,
        String description
) {
    public static WalletTransactionResponse from(WalletTransaction tx) {
        return new WalletTransactionResponse(
                tx.getId(),
                tx.getCreatedDate(),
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
