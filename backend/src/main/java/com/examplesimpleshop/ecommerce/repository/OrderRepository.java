package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.Order;
import com.examplesimpleshop.ecommerce.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long>,
        JpaSpecificationExecutor<Order> {
    List<Order> findAllByDeletedDateIsNullOrderByOrderDateDesc();
    Optional<Order> findByIdAndDeletedDateIsNull(Long id);
    long countByDeletedDateIsNull();
    long countByStatusAndDeletedDateIsNull(OrderStatus status);
    List<Order> findByUserIdAndDeletedDateIsNullOrderByOrderDateDesc(Long userId);
    List<Order> findByOrderCodeAndPaymentLinkIdAndStatusAndDeletedDateIsNull(Long orderCode, String paymentLinkId, OrderStatus status);

    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o WHERE o.deletedDate IS NULL AND o.status = :status")
    BigDecimal sumTotalAmountByStatus(@Param("status") OrderStatus status);

    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o WHERE o.deletedDate IS NULL AND o.status <> :excludedStatus")
    BigDecimal sumTotalAmountExcludingStatus(@Param("excludedStatus") OrderStatus excludedStatus);

    @Query("SELECT o.status, COUNT(o), COALESCE(SUM(o.totalAmount), 0) FROM Order o " +
           "WHERE o.deletedDate IS NULL GROUP BY o.status")
    List<Object[]> countAndSumByStatus();

    @Query("SELECT o.orderDate, o.totalAmount, o.status FROM Order o " +
           "WHERE o.deletedDate IS NULL AND o.status <> :excludedStatus " +
           "AND o.orderDate >= :startDate AND o.orderDate < :endDate " +
           "ORDER BY o.orderDate ASC")
    List<Object[]> findOrderRevenueRowsInRange(
            @Param("excludedStatus") OrderStatus excludedStatus,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate);
}
