package com.examplesimpleshop.ecommerce.repository;

import com.examplesimpleshop.ecommerce.entity.WalletTransaction;
import com.examplesimpleshop.ecommerce.entity.WalletTransactionType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WalletTransactionRepository extends JpaRepository<WalletTransaction, Long> {

    Page<WalletTransaction> findByUserIdOrderByIdDesc(Long userId, Pageable pageable);

    Page<WalletTransaction> findByUserIdAndTypeOrderByIdDesc(
            Long userId, WalletTransactionType type, Pageable pageable);
}
