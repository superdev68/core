package com.examplesimpleshop.ecommerce.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "payos_webhook_logs")
@Getter
@Setter
public class PayosWebhookLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @CreationTimestamp
    @Column(name = "created_date", nullable = false, updatable = false)
    private LocalDateTime createdDate;

    @UpdateTimestamp
    @Column(name = "modified_date", nullable = false)
    private LocalDateTime modifiedDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "event_type", nullable = false, length = 20)
    private PayosWebhookEventType eventType = PayosWebhookEventType.payment;

    @Column(name = "order_code")
    private Long orderCode;

    @Column(name = "payout_id", length = 64)
    private String payoutId;

    @Column(name = "signature_valid", nullable = false)
    private Boolean signatureValid = false;

    @Column(name = "processed", nullable = false)
    private Boolean processed = false;

    @Column(name = "error_message", length = 500)
    private String errorMessage;

    @Column(name = "raw_body", nullable = false, columnDefinition = "MEDIUMTEXT")
    private String rawBody;
}
