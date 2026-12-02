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
        };
    }
}
