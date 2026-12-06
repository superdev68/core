package com.examplesimpleshop.ecommerce.dto.wallet;

import com.examplesimpleshop.ecommerce.entity.WalletInvoiceStatus;
import com.examplesimpleshop.ecommerce.entity.WalletTopup;
import com.examplesimpleshop.ecommerce.entity.WalletTopupStatus;

import java.time.LocalDateTime;

public record AdminWalletTopupResponse(
        Long id,
        Long userId,
        String userName,
        String userEmail,
        String code,
        Long orderCode,
        Long amountVnd,
        Long receivedAmountVnd,
        WalletTopupStatus status,
        String checkoutUrl,
        String payosReference,
        LocalDateTime paidDate,
        LocalDateTime expiredDate,
        WalletInvoiceStatus invoiceStatus,
        LocalDateTime createdDate
) {
    public static AdminWalletTopupResponse of(WalletTopup t, String userName, String userEmail) {
        return new AdminWalletTopupResponse(
                t.getId(),
                t.getUserId(),
                userName,
                userEmail,
                t.getCode(),
                t.getOrderCode(),
                t.getAmountVnd(),
                t.getReceivedAmountVnd(),
                t.getStatus(),
                t.getCheckoutUrl(),
                t.getPayosReference(),
                t.getPaidDate(),
                t.getExpiredDate(),
                t.getInvoiceStatus(),
                t.getCreatedDate()
        );
    }
}
