package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.Wallet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface WalletRepository extends JpaRepository<Wallet, Long> {

    Optional<Wallet> findByUserIdAndDeletedDateIsNull(Long userId);

    @Modifying
    @Query(value = "INSERT INTO wallets (user_id) VALUES (:userId) ON DUPLICATE KEY UPDATE user_id = user_id", nativeQuery = true)
    void ensureWalletExists(@Param("userId") Long userId);

    @Modifying
    @Query(value = "UPDATE wallets SET balance = balance + :amount WHERE user_id = :userId", nativeQuery = true)
    int addBalance(@Param("userId") Long userId, @Param("amount") long amount);

    @Query(value = "SELECT balance FROM wallets WHERE user_id = :userId", nativeQuery = true)
    Long findBalanceByUserId(@Param("userId") Long userId);

    @Modifying
    @Query(value = "UPDATE wallets SET balance = balance + :delta WHERE user_id = :userId AND balance + :delta >= 0", nativeQuery = true)
    int adjustBalance(@Param("userId") Long userId, @Param("delta") long delta);

    @Query(value = "SELECT COALESCE(SUM(balance), 0) FROM wallets WHERE deleted_date IS NULL", nativeQuery = true)
    Long sumAllBalances();
}
