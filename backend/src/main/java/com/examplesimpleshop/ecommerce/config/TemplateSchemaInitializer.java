package com.examplesimpleshop.ecommerce.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

@Configuration
public class TemplateSchemaInitializer {

    private static final Logger log = LoggerFactory.getLogger(TemplateSchemaInitializer.class);

    @Bean
    CommandLineRunner ensureTemplateTagMappingsTable(JdbcTemplate jdbcTemplate) {
        return args -> {
            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS template_tag_mappings (
                        template_id   BIGINT        NOT NULL,
                        tag_id        BIGINT        NOT NULL,
                        created_date  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        PRIMARY KEY (template_id, tag_id),
                        KEY idx_template_tag_mappings_tag (tag_id),
                        CONSTRAINT fk_template_tag_mappings_template FOREIGN KEY (template_id) REFERENCES templates (id) ON DELETE CASCADE,
                        CONSTRAINT fk_template_tag_mappings_tag      FOREIGN KEY (tag_id)      REFERENCES template_tags (id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """);
            } catch (Exception ex) {
                log.warn("Không thể tự động kiểm tra/tạo bảng template_tag_mappings: {}", ex.getMessage());
            }

            try {
                jdbcTemplate.execute("""
                    CREATE TABLE IF NOT EXISTS template_orders (
                        id             BIGINT         NOT NULL AUTO_INCREMENT,
                        user_id        BIGINT         NULL,
                        template_id    BIGINT         NOT NULL,
                        template_title VARCHAR(200)   NOT NULL,
                        template_slug  VARCHAR(200)   NULL,
                        price          DECIMAL(12,2)  NOT NULL DEFAULT 0.00,
                        currency       CHAR(3)        NOT NULL DEFAULT 'USD',
                        customer_name  VARCHAR(255)   NULL,
                        phone          VARCHAR(50)    NOT NULL,
                        email          VARCHAR(255)   NULL,
                        note           TEXT           NULL,
                        status         VARCHAR(20)    NOT NULL DEFAULT 'NEW',
                        created_at     DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        PRIMARY KEY (id),
                        KEY idx_template_orders_user (user_id),
                        KEY idx_template_orders_template (template_id),
                        KEY idx_template_orders_created (created_at)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
                    """);

                Integer hasUserIdColumn = jdbcTemplate.queryForObject("""
                    SELECT COUNT(*)
                    FROM INFORMATION_SCHEMA.COLUMNS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'template_orders'
                      AND COLUMN_NAME = 'user_id'
                    """, Integer.class);
                if (hasUserIdColumn != null && hasUserIdColumn == 0) {
                    jdbcTemplate.execute("ALTER TABLE template_orders ADD COLUMN user_id BIGINT NULL AFTER id");
                }

                Integer hasPaymentMethodColumn = jdbcTemplate.queryForObject("""
                    SELECT COUNT(*)
                    FROM INFORMATION_SCHEMA.COLUMNS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'template_orders'
                      AND COLUMN_NAME = 'payment_method'
                    """, Integer.class);
                if (hasPaymentMethodColumn != null && hasPaymentMethodColumn == 0) {
                    jdbcTemplate.execute("ALTER TABLE template_orders ADD COLUMN payment_method VARCHAR(20) NOT NULL DEFAULT 'CONTACT' AFTER status");
                }
            } catch (Exception ex) {
                log.warn("Không thể tự động kiểm tra/tạo bảng template_orders: {}", ex.getMessage());
            }
        };
    }
}
