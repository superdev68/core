package com.examplesimpleshop.ecommerce.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "pricing_packages")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PricingPackage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pricing_table_id", nullable = false)
    private PricingTable pricingTable;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(nullable = false, length = 255)
    private String slug;

    @Column(name = "short_description", length = 500)
    private String shortDescription;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "price_type", nullable = false)
    private PriceType priceType = PriceType.fixed;

    @Column(name = "price_min", precision = 15, scale = 2)
    private BigDecimal priceMin;

    @Column(name = "price_max", precision = 15, scale = 2)
    private BigDecimal priceMax;

    @Column(name = "price_label", length = 100)
    private String priceLabel;

    @Column(nullable = false, length = 10)
    private String currency = "VND";

    @Column(length = 100)
    private String duration;

    @Column(name = "button_text", length = 100)
    private String buttonText = "Liên hệ";

    @Column(name = "button_url", length = 500)
    private String buttonUrl;

    @Column(name = "is_featured", nullable = false)
    private Boolean isFeatured = false;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 0;

    @JsonIgnore
    @OneToMany(mappedBy = "pricingPackage", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<PricingPackageFeature> packageFeatures = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
