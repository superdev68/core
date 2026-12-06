package com.examplesimpleshop.ecommerce.service.ext.impl;

import com.examplesimpleshop.ecommerce.service.ext.PaymentService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import vn.payos.PayOS;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkRequest;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkResponse;
import vn.payos.model.v2.paymentRequests.PaymentLink;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
@Slf4j
public class PaymentServiceImpl implements PaymentService {
    private final PayOS payOS;

    @Value("${payos.cancel-url:https://banmacbook.com/cart}")
    private String cancelUrl;

    @Value("${payos.return-url:https://banmacbook.com}")
    private String returnUrl;

    @Value("${payos.wallet-cancel-url:${payos.cancel-url:https://banmacbook.com/cart}}")
    private String walletCancelUrl;

    @Value("${payos.wallet-return-url:${payos.return-url:https://banmacbook.com}}")
    private String walletReturnUrl;

    public PaymentServiceImpl(PayOS payOS) {
        this.payOS = payOS;
    }

    @Override
    public CreatePaymentLinkResponse createPaymentLink(Long orderCode, BigDecimal total) {
        try {
            long amount = total.setScale(0, RoundingMode.HALF_UP).longValueExact();
            if (amount <= 0) {
                throw new IllegalArgumentException("Số tiền thanh toán phải lớn hơn 0");
            }
            CreatePaymentLinkRequest paymentRequest = CreatePaymentLinkRequest.builder()
                    .orderCode(orderCode)
                    .amount(amount)
                    .description("Thanh toán đơn hàng")
                    .cancelUrl(cancelUrl)
                    .returnUrl(returnUrl)
                    .build();
            return payOS.paymentRequests().create(paymentRequest);
        } catch (Exception e) {
            log.error("Failed to create payment link", e);
            return null;
        }
    }

    @Override
    public CreatePaymentLinkResponse createTopupPaymentLink(Long orderCode, long amountVnd, String description, Long expiredAtEpochSeconds) {
        if (amountVnd <= 0) {
            throw new IllegalArgumentException("Số tiền nạp phải lớn hơn 0");
        }
        try {
            CreatePaymentLinkRequest.CreatePaymentLinkRequestBuilder builder = CreatePaymentLinkRequest.builder()
                    .orderCode(orderCode)
                    .amount(amountVnd)
                    .description(description)
                    .cancelUrl(walletCancelUrl)
                    .returnUrl(walletReturnUrl);
            if (expiredAtEpochSeconds != null) {
                builder.expiredAt(expiredAtEpochSeconds);
            }
            return payOS.paymentRequests().create(builder.build());
        } catch (Exception e) {
            log.error("Failed to create wallet topup payment link for orderCode={}", orderCode, e);
            return null;
        }
    }

    @Override
    public PaymentLink getPaymentLinkInfo(Long orderCode) {
        if (orderCode == null) {
            return null;
        }
        try {
            return payOS.paymentRequests().get(orderCode);
        } catch (Exception e) {
            log.warn("Failed to query PayOS payment link info for orderCode={}: {}", orderCode, e.getMessage());
            return null;
        }
    }
}
