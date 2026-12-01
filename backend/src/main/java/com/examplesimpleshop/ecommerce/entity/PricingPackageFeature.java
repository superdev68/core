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

@Entity
@Table(
    name = "pricing_package_features",
    uniqueConstraints = @UniqueConstraint(name = "uk_package_feature", columnNames = {"package_id", "feature_id"})
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PricingPackageFeature {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "package_id", nullable = false)
    private PricingPackage pricingPackage;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "feature_id", nullable = false)
    private PricingFeature feature;

    @Column(name = "value_text", length = 500)
    private String valueText;

    @Column(name = "value_number", precision = 15, scale = 2)
    private BigDecimal valueNumber;

    @Column(name = "is_included", nullable = false)
    private Boolean isIncluded = true;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 0;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
