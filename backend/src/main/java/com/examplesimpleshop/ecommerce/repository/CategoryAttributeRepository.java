package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.CategoryAttribute;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CategoryAttributeRepository extends JpaRepository<CategoryAttribute, String> {
    List<CategoryAttribute> findAllByDeletedDateIsNullOrderBySortOrderAsc();
}