package com.examplesimpleshop.ecommerce.entity;

import com.examplesimpleshop.ecommerce.entity.base.BaseEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "creators")
@Getter
@Setter
public class Creator extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, unique = true, length = 150)
    private String slug;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    @Column(name = "profile_url", length = 500)
    private String profileUrl;

    public Creator() {
    }
}
