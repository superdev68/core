package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.TemplateOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TemplateOrderRepository extends JpaRepository<TemplateOrder, Long> {
    List<TemplateOrder> findAllByOrderByCreatedAtDesc();
}
