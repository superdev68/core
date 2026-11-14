package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.Order;
import com.examplesimpleshop.ecommerce.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long>,
        JpaSpecificationExecutor<Order> {
    List<Order> findByUserIdOrderByOrderDateDesc(Long userId);
    List<Order> findByOrderCodeAndPaymentLinkIdAndStatus(Long orderCode, String paymentLinkId, OrderStatus status);
}
