package com.examplesimpleshop.ecommerce.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "brands")
@Getter
@Setter
public class Brand {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;

    @Column(name = "image_url", nullable = false, columnDefinition = "LONGTEXT")
    private String imageUrl;

    @Column(length = 500)
    private String description;

    @Column(nullable = false)
    private Boolean active = true;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder = 0;

    @Column(name = "created_date", nullable = false, updatable = false)
    private LocalDateTime createdDate;

    @Column(name = "modified_date", nullable = false)
    private LocalDateTime modifiedDate;

    @Column(name = "deleted_date")
    private LocalDateTime deletedDate;

    public Brand() {
    }

    public Brand(String name, String imageUrl, String description, Boolean active, Integer displayOrder) {
        this.name = name;
        this.imageUrl = imageUrl;
        this.description = description;
        this.active = active != null ? active : true;
        this.displayOrder = displayOrder != null ? displayOrder : 0;
    }

    public String getImageUrl() {
        if (this.imageUrl != null 
                && !this.imageUrl.startsWith("http://") 
                && !this.imageUrl.startsWith("https://")
                && !this.imageUrl.startsWith("data:")) {
            String path = this.imageUrl.startsWith("/") ? this.imageUrl : "/" + this.imageUrl;
            return "http://localhost:8181" + path;
        }
        return this.imageUrl;
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (this.createdDate == null) {
            this.createdDate = now;
        }
        if (this.modifiedDate == null) {
            this.modifiedDate = now;
        }
        if (this.active == null) {
            this.active = true;
        }
        if (this.displayOrder == null) {
            this.displayOrder = 0;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.modifiedDate = LocalDateTime.now();
        if (this.active == null) {
            this.active = true;
        }
        if (this.displayOrder == null) {
            this.displayOrder = 0;
        }
    }
}
