package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.Order;
import com.examplesimpleshop.ecommerce.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long>,
        JpaSpecificationExecutor<Order> {
    List<Order> findAllByDeletedDateIsNullOrderByOrderDateDesc();
    Optional<Order> findByIdAndDeletedDateIsNull(Long id);
    long countByDeletedDateIsNull();
    List<Order> findByUserIdAndDeletedDateIsNullOrderByOrderDateDesc(Long userId);
    List<Order> findByOrderCodeAndPaymentLinkIdAndStatusAndDeletedDateIsNull(Long orderCode, String paymentLinkId, OrderStatus status);
}
