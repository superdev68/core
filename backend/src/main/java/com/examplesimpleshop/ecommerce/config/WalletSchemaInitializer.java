package com.examplesimpleshop.ecommerce.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

@Configuration
public class WalletSchemaInitializer {

    private static final Logger log = LoggerFactory.getLogger(WalletSchemaInitializer.class);

    @Bean
    CommandLineRunner ensureWalletTables(JdbcTemplate jdbcTemplate) {
        return args -> {
            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS wallets (
                        id             BIGINT   NOT NULL AUTO_INCREMENT,
                        created_date   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        modified_date  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        deleted_date   DATETIME NULL,
                        user_id        BIGINT   NOT NULL,
                        balance        BIGINT   NOT NULL DEFAULT 0,
                        PRIMARY KEY (id),
                        UNIQUE KEY uq_wallets_user_id (user_id),
                        CONSTRAINT chk_wallets_balance CHECK (balance >= 0)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """);

                Integer hasUniqueUserId = jdbcTemplate.queryForObject("""
                    SELECT COUNT(*)
                    FROM INFORMATION_SCHEMA.STATISTICS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'wallets'
                      AND COLUMN_NAME = 'user_id'
                      AND NON_UNIQUE = 0
                    """, Integer.class);
                if (hasUniqueUserId != null && hasUniqueUserId == 0) {
                    jdbcTemplate.execute("ALTER TABLE wallets ADD UNIQUE KEY uq_wallets_user_id (user_id)");
                    log.info("Đã tự động thêm UNIQUE KEY uq_wallets_user_id cho bảng wallets.");
                }
            } catch (Exception ex) {
                log.warn("Không thể tự động kiểm tra/tạo bảng wallets: {}", ex.getMessage());
            }

            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS wallet_topups (
                        id                   BIGINT       NOT NULL AUTO_INCREMENT,
                        created_date         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        modified_date        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        deleted_date         DATETIME     NULL,
                        user_id              BIGINT       NOT NULL,
                        code                 VARCHAR(20)  NOT NULL,
                        order_code           BIGINT       NOT NULL,
                        payment_link_id      VARCHAR(64)  NULL,
                        checkout_url         VARCHAR(500) NULL,
                        amount_vnd           BIGINT       NOT NULL,
                        received_amount_vnd  BIGINT       NULL,
                        status               ENUM('pending','paid','cancelled','expired') NOT NULL DEFAULT 'pending',
                        payos_reference      VARCHAR(64)  NULL,
                        paid_date            DATETIME     NULL,
                        expired_date         DATETIME     NULL,
                        invoice_info         JSON         NULL,
                        invoice_status       ENUM('none','pending','issued','failed') NOT NULL DEFAULT 'none',
                        invoice_number       VARCHAR(50)  NULL,
                        invoice_url          VARCHAR(500) NULL,
                        PRIMARY KEY (id),
                        UNIQUE KEY uq_wallet_topups_code (code),
                        UNIQUE KEY uq_wallet_topups_order_code (order_code),
                        UNIQUE KEY uq_wallet_topups_link (payment_link_id),
                        KEY idx_wallet_topups_user (user_id, created_date),
                        KEY idx_wallet_topups_status (status, created_date)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """);
            } catch (Exception ex) {
                log.warn("Không thể tự động kiểm tra/tạo bảng wallet_topups: {}", ex.getMessage());
            }

            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS wallet_transactions (
                        id             BIGINT       NOT NULL AUTO_INCREMENT,
                        created_date   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        user_id        BIGINT       NOT NULL,
                        type           ENUM('topup','purchase','refund','withdraw','withdraw_refund','adjust') NOT NULL,
                        amount         BIGINT       NOT NULL,
                        balance_after  BIGINT       NOT NULL,
                        ref_type       VARCHAR(30)  NULL,
                        ref_id         BIGINT       NULL,
                        ref_code       VARCHAR(30)  NULL,
                        description    VARCHAR(255) NULL,
                        PRIMARY KEY (id),
                        UNIQUE KEY uq_wallet_transactions_ref (ref_type, ref_id, type),
                        KEY idx_wallet_transactions_user (user_id, id)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """);
            } catch (Exception ex) {
                log.warn("Không thể tự động kiểm tra/tạo bảng wallet_transactions: {}", ex.getMessage());
            }

            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS payos_webhook_logs (
                        id               BIGINT       NOT NULL AUTO_INCREMENT,
                        created_date     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        modified_date    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        event_type       ENUM('payment','payout') NOT NULL DEFAULT 'payment',
                        order_code       BIGINT       NULL,
                        payout_id        VARCHAR(64)  NULL,
                        signature_valid  TINYINT(1)   NOT NULL DEFAULT 0,
                        processed        TINYINT(1)   NOT NULL DEFAULT 0,
                        error_message    VARCHAR(500) NULL,
                        raw_body         MEDIUMTEXT   NOT NULL,
                        PRIMARY KEY (id),
                        KEY idx_payos_webhook_order (order_code),
                        KEY idx_payos_webhook_payout (payout_id),
                        KEY idx_payos_webhook_pending (processed, created_date)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """);
            } catch (Exception ex) {
                log.warn("Không thể tự động kiểm tra/tạo bảng payos_webhook_logs: {}", ex.getMessage());
            }
        };
    }
}
