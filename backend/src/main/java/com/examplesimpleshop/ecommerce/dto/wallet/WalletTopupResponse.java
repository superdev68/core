package com.examplesimpleshop.ecommerce.dto.wallet;

import com.examplesimpleshop.ecommerce.entity.WalletInvoiceStatus;
import com.examplesimpleshop.ecommerce.entity.WalletTopup;
import com.examplesimpleshop.ecommerce.entity.WalletTopupStatus;

import java.time.LocalDateTime;

public record WalletTopupResponse(
        Long id,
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
        String invoiceNumber,
        String invoiceUrl,
        LocalDateTime createdDate
) {
    public static WalletTopupResponse from(WalletTopup t) {
        return new WalletTopupResponse(
                t.getId(),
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
                t.getInvoiceNumber(),
                t.getInvoiceUrl(),
                t.getCreatedDate()
        );
    }
}
