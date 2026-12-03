package com.examplesimpleshop.ecommerce.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

@Configuration
public class CategorySchemaInitializer {

    private static final Logger log = LoggerFactory.getLogger(CategorySchemaInitializer.class);

    @Bean
    CommandLineRunner ensureCategoryExtraColumns(JdbcTemplate jdbcTemplate) {
        return args -> {
            ensureColumn(
                    jdbcTemplate,
                    "link",
                    "ALTER TABLE categories ADD COLUMN link VARCHAR(500) NULL AFTER description",
                    null
            );
            ensureColumn(
                    jdbcTemplate,
                    "icon",
                    "ALTER TABLE categories ADD COLUMN icon VARCHAR(500) NULL AFTER link",
                    "ALTER TABLE categories MODIFY COLUMN icon VARCHAR(500) NULL"
            );
        };
    }

    private void ensureColumn(JdbcTemplate jdbcTemplate, String columnName, String addSql, String widenSql) {
        try {
            Integer maxLen = jdbcTemplate.query(
                    """
                    SELECT CHARACTER_MAXIMUM_LENGTH
                    FROM information_schema.COLUMNS
                    WHERE TABLE_SCHEMA = DATABASE()
                      AND TABLE_NAME = 'categories'
                      AND COLUMN_NAME = ?
                    """,
                    rs -> rs.next() ? rs.getInt(1) : null,
                    columnName
            );
            if (maxLen == null) {
                jdbcTemplate.execute(addSql);
                log.info("Đã tự động thêm cột '{}' vào bảng categories.", columnName);
            } else if (widenSql != null && maxLen < 500) {
                jdbcTemplate.execute(widenSql);
                log.info("Đã tự động mở rộng cột '{}' bảng categories lên VARCHAR(500).", columnName);
            }
        } catch (Exception ex) {
            log.warn("Không thể tự động kiểm tra/cập nhật cột '{}' cho bảng categories: {}", columnName, ex.getMessage());
        }
    }
}
