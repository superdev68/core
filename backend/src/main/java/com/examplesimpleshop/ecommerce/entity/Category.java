package com.examplesimpleshop.ecommerce.entity;

import com.examplesimpleshop.ecommerce.entity.base.BaseEntity;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "categories")
@Getter
@Setter
public class Category extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false, unique = true)
    private String name;

    @Column(length = 500)
    private String description;

    @Column(length = 500)
    private String link;

    @Column(length = 500)
    private String icon;

    @Column(name = "parent_id")
    private String parentId;

    @Transient
    private String parentName;

    @Transient
    private Long productCount = 0L;

    @Transient
    private Long subCategoryCount = 0L;

    @JsonIgnore
    @OneToMany(mappedBy = "category")
    private List<Product> products = new ArrayList<>();

    public Category() {
    }

    public Category(String name, String description) {
        this.name = name;
        this.description = description;
    }

    public Category(String name, String description, String parentId) {
        this.name = name;
        this.description = description;
        this.parentId = parentId;
    }
}
