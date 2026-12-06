package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.WalletTopup;
import com.examplesimpleshop.ecommerce.entity.WalletTopupStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface WalletTopupRepository extends JpaRepository<WalletTopup, Long> {

    Optional<WalletTopup> findByOrderCode(Long orderCode);

    Optional<WalletTopup> findByIdAndUserIdAndDeletedDateIsNull(Long id, Long userId);

    boolean existsByCode(String code);

    boolean existsByOrderCode(Long orderCode);

    Page<WalletTopup> findByUserIdAndDeletedDateIsNullOrderByCreatedDateDesc(Long userId, Pageable pageable);

    Page<WalletTopup> findByUserIdAndStatusAndDeletedDateIsNullOrderByCreatedDateDesc(
            Long userId, WalletTopupStatus status, Pageable pageable);

    @Modifying
    @Query(value = """
            UPDATE wallet_topups
               SET status = 'paid',
                   received_amount_vnd = :amount,
                   paid_date = NOW(),
                   payos_reference = :reference
             WHERE order_code = :orderCode
               AND status IN ('pending', 'expired', 'cancelled')
            """, nativeQuery = true)
    int markPaidByOrderCode(@Param("orderCode") Long orderCode,
                            @Param("amount") long amount,
                            @Param("reference") String reference);

    @Modifying
    @Query(value = "UPDATE wallet_topups SET status = 'cancelled' WHERE id = :id AND status = 'pending'", nativeQuery = true)
    int markCancelledIfPending(@Param("id") Long id);

    @Modifying
    @Query(value = "UPDATE wallet_topups SET status = 'expired' WHERE status = 'pending' AND expired_date IS NOT NULL AND expired_date < NOW()", nativeQuery = true)
    int markExpiredPendingTopups();

    long countByStatusAndDeletedDateIsNull(WalletTopupStatus status);

    @Query(value = "SELECT COALESCE(SUM(COALESCE(received_amount_vnd, amount_vnd)), 0) FROM wallet_topups WHERE status = 'paid' AND deleted_date IS NULL", nativeQuery = true)
    Long sumPaidTopupAmount();
}
