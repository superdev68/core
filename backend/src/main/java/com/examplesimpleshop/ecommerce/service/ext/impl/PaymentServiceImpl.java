package com.examplesimpleshop.ecommerce.service.ext.impl;

import com.examplesimpleshop.ecommerce.service.ext.PaymentService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import vn.payos.PayOS;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkRequest;
import vn.payos.model.v2.paymentRequests.CreatePaymentLinkResponse;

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

    public PaymentServiceImpl(PayOS payOS) {
        this.payOS = payOS;
    }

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
}
