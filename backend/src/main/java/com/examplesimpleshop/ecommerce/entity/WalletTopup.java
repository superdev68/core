package com.examplesimpleshop.ecommerce.entity;

import com.examplesimpleshop.ecommerce.entity.base.BaseEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "wallet_topups")
@Getter
@Setter
public class WalletTopup extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "code", nullable = false, unique = true, length = 20)
    private String code;

    @Column(name = "order_code", nullable = false, unique = true)
    private Long orderCode;

    @Column(name = "payment_link_id", unique = true, length = 64)
    private String paymentLinkId;

    @Column(name = "checkout_url", length = 500)
    private String checkoutUrl;

    @Column(name = "amount_vnd", nullable = false)
    private Long amountVnd;

    @Column(name = "received_amount_vnd")
    private Long receivedAmountVnd;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private WalletTopupStatus status = WalletTopupStatus.pending;

    @Column(name = "payos_reference", length = 64)
    private String payosReference;

    @Column(name = "paid_date")
    private LocalDateTime paidDate;

    @Column(name = "expired_date")
    private LocalDateTime expiredDate;

    @Column(name = "invoice_info", columnDefinition = "json")
    private String invoiceInfo;

    @Enumerated(EnumType.STRING)
    @Column(name = "invoice_status", nullable = false, length = 20)
    private WalletInvoiceStatus invoiceStatus = WalletInvoiceStatus.none;

    @Column(name = "invoice_number", length = 50)
    private String invoiceNumber;

    @Column(name = "invoice_url", length = 500)
    private String invoiceUrl;
}
