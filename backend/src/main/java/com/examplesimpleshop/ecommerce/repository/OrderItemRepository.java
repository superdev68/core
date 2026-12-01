package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.OrderItem;
import com.examplesimpleshop.ecommerce.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    @Query("SELECT oi.product.id, COALESCE(SUM(oi.quantity), 0), COALESCE(SUM(oi.price * oi.quantity), 0) " +
           "FROM OrderItem oi " +
           "JOIN oi.order o " +
           "WHERE oi.deletedDate IS NULL " +
           "AND o.deletedDate IS NULL " +
           "AND oi.product.deletedDate IS NULL " +
           "AND o.status <> :excludedStatus " +
           "AND (:startDate IS NULL OR o.orderDate >= :startDate) " +
           "AND (:endDate IS NULL OR o.orderDate < :endDate) " +
           "GROUP BY oi.product.id")
    List<Object[]> aggregateProductSales(
            @Param("excludedStatus") OrderStatus excludedStatus,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);
}
