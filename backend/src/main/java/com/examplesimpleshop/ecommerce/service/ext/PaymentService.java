package com.examplesimpleshop.ecommerce.service.ext;

import vn.payos.model.v2.paymentRequests.CreatePaymentLinkResponse;
import vn.payos.model.v2.paymentRequests.PaymentLink;

import java.math.BigDecimal;

public interface PaymentService {
    CreatePaymentLinkResponse createPaymentLink(Long orderCode, BigDecimal total);

    CreatePaymentLinkResponse createTopupPaymentLink(Long orderCode, long amountVnd, String description, Long expiredAtEpochSeconds);

    PaymentLink getPaymentLinkInfo(Long orderCode);
}