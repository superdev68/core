package com.examplesimpleshop.ecommerce.service.ext;

import vn.payos.model.v2.paymentRequests.CreatePaymentLinkResponse;

import java.math.BigDecimal;

public interface PaymentService {
    CreatePaymentLinkResponse createPaymentLink(Long orderCode, BigDecimal total);
}