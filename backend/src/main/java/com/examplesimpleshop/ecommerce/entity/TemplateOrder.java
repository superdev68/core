package com.examplesimpleshop.ecommerce.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "template_orders")
@Getter
@Setter
public class TemplateOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "template_id", nullable = false)
    private Long templateId;

    @Column(name = "template_title", nullable = false, length = 200)
    private String templateTitle;

    @Column(name = "template_slug", length = 200)
    private String templateSlug;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price = BigDecimal.ZERO;

    @Column(nullable = false, length = 3, columnDefinition = "CHAR(3)")
    private String currency = "USD";

    @Column(name = "customer_name", length = 255)
    private String customerName;

    @Column(nullable = false, length = 50)
    private String phone;

    @Column(length = 255)
    private String email;

    @Column(columnDefinition = "TEXT")
    private String note;

    @Column(nullable = false, length = 20)
    private String status = "NEW";

    @Column(name = "payment_method", nullable = false, length = 20)
    private String paymentMethod = "CONTACT";

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.status == null || this.status.isBlank()) {
            this.status = "NEW";
        }
        if (this.paymentMethod == null || this.paymentMethod.isBlank()) {
            this.paymentMethod = "CONTACT";
        }
    }
}
