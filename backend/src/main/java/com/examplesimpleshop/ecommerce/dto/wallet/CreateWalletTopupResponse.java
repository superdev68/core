package com.examplesimpleshop.ecommerce.dto.wallet;

import com.examplesimpleshop.ecommerce.entity.WalletTopup;
import com.examplesimpleshop.ecommerce.entity.WalletTopupStatus;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkResponse;

import java.time.LocalDateTime;

public record CreateWalletTopupResponse(
        Long id,
        String code,
        Long orderCode,
        Long amountVnd,
        String checkoutUrl,
        String qrCode,
        String bin,
        String accountNumber,
        String accountName,
        String description,
        WalletTopupStatus status,
        LocalDateTime expiredDate
) {
    public static CreateWalletTopupResponse of(WalletTopup topup, CreatePaymentLinkResponse paymentLink) {
        return new CreateWalletTopupResponse(
                topup.getId(),
                topup.getCode(),
                topup.getOrderCode(),
                topup.getAmountVnd(),
                topup.getCheckoutUrl(),
                paymentLink != null ? paymentLink.getQrCode() : null,
                paymentLink != null ? paymentLink.getBin() : null,
                paymentLink != null ? paymentLink.getAccountNumber() : null,
                paymentLink != null ? paymentLink.getAccountName() : null,
                paymentLink != null ? paymentLink.getDescription() : ("Nap vi " + topup.getCode()),
                topup.getStatus(),
                topup.getExpiredDate()
        );
    }
}
