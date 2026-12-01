
-- =====================================================
-- FILE: sdn_pricing_database.sql
-- DATABASE: SDN Pricing Management
-- MYSQL: 8.0+
-- =====================================================

CREATE DATABASE IF NOT EXISTS sdn_pricing
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE sdn_pricing;

-- =====================================================
-- 1. PRICING CATEGORIES
-- =====================================================

CREATE TABLE IF NOT EXISTS pricing_categories (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT NULL,
    status TINYINT NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,

    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 2. PRICING TABLES
-- =====================================================

CREATE TABLE IF NOT EXISTS pricing_tables (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    category_id BIGINT UNSIGNED NOT NULL,

    title VARCHAR(255) NOT NULL,
    subtitle VARCHAR(500) NULL,
    description TEXT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,

    status TINYINT NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,

    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_category_id (category_id),
    INDEX idx_status (status),

    CONSTRAINT fk_pricing_tables_category
        FOREIGN KEY (category_id)
        REFERENCES pricing_categories(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 3. PRICING PACKAGES
-- =====================================================

CREATE TABLE IF NOT EXISTS pricing_packages (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pricing_table_id BIGINT UNSIGNED NOT NULL,

    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,

    short_description VARCHAR(500) NULL,
    description TEXT NULL,

    price_type ENUM(
        'fixed',
        'from',
        'range',
        'contact'
    ) NOT NULL DEFAULT 'fixed',

    price_min DECIMAL(15,2) NULL,
    price_max DECIMAL(15,2) NULL,
    price_label VARCHAR(100) NULL,

    currency VARCHAR(10) NOT NULL DEFAULT 'VND',

    duration VARCHAR(100) NULL,

    button_text VARCHAR(100) DEFAULT 'Liên hệ',
    button_url VARCHAR(500) NULL,

    is_featured TINYINT NOT NULL DEFAULT 0,
    is_active TINYINT NOT NULL DEFAULT 1,

    sort_order INT NOT NULL DEFAULT 0,

    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uk_table_slug (pricing_table_id, slug),

    INDEX idx_pricing_table (pricing_table_id),
    INDEX idx_active (is_active),
    INDEX idx_featured (is_featured),

    CONSTRAINT fk_pricing_packages_table
        FOREIGN KEY (pricing_table_id)
        REFERENCES pricing_tables(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 4. PRICING FEATURES
-- =====================================================

CREATE TABLE IF NOT EXISTS pricing_features (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    name VARCHAR(255) NOT NULL,
    description TEXT NULL,

    group_name VARCHAR(255) NULL,

    value_type ENUM(
        'text',
        'boolean',
        'number'
    ) NOT NULL DEFAULT 'text',

    sort_order INT NOT NULL DEFAULT 0,
    is_active TINYINT NOT NULL DEFAULT 1,

    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_group_name (group_name),
    INDEX idx_feature_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 5. PRICING PACKAGE FEATURES
-- =====================================================

CREATE TABLE IF NOT EXISTS pricing_package_features (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

    package_id BIGINT UNSIGNED NOT NULL,
    feature_id BIGINT UNSIGNED NOT NULL,

    value_text VARCHAR(500) NULL,
    value_number DECIMAL(15,2) NULL,

    is_included TINYINT NOT NULL DEFAULT 1,

    sort_order INT NOT NULL DEFAULT 0,

    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uk_package_feature (
        package_id,
        feature_id
    ),

    INDEX idx_feature_id (feature_id),

    CONSTRAINT fk_package_features_package
        FOREIGN KEY (package_id)
        REFERENCES pricing_packages(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,

    CONSTRAINT fk_package_features_feature
        FOREIGN KEY (feature_id)
        REFERENCES pricing_features(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 6. SAMPLE DATA: CATEGORY
-- =====================================================

INSERT INTO pricing_categories
(name, slug, description, sort_order)
VALUES
(
    'Thiết kế website',
    'thiet-ke-website',
    'Các dịch vụ thiết kế và phát triển website',
    1
);


-- =====================================================
-- 7. SAMPLE DATA: PRICING TABLE
-- =====================================================

INSERT INTO pricing_tables
(category_id, title, subtitle, description, slug, sort_order)
SELECT
    id,
    'Bảng giá thiết kế website',
    'Giải pháp website chuyên nghiệp cho doanh nghiệp',
    'Lựa chọn gói thiết kế website phù hợp với nhu cầu.',
    'thiet-ke-website',
    1
FROM pricing_categories
WHERE slug = 'thiet-ke-website';


-- =====================================================
-- 8. SAMPLE DATA: PACKAGES
-- =====================================================

INSERT INTO pricing_packages
(
    pricing_table_id,
    name,
    slug,
    short_description,
    price_type,
    price_min,
    price_max,
    price_label,
    duration,
    button_text,
    button_url,
    is_featured,
    sort_order
)
SELECT
    pt.id,
    p.name,
    p.slug,
    p.short_description,
    p.price_type,
    p.price_min,
    p.price_max,
    p.price_label,
    p.duration,
    p.button_text,
    p.button_url,
    p.is_featured,
    p.sort_order
FROM pricing_tables pt
JOIN (
    SELECT
        'Website cơ bản' AS name,
        'website-co-ban' AS slug,
        'Phù hợp cá nhân và doanh nghiệp nhỏ' AS short_description,
        'from' AS price_type,
        5000000 AS price_min,
        NULL AS price_max,
        'Từ 5 triệu' AS price_label,
        '5-7 ngày' AS duration,
        'Tư vấn ngay' AS button_text,
        NULL AS button_url,
        0 AS is_featured,
        1 AS sort_order

    UNION ALL

    SELECT
        'Website doanh nghiệp',
        'website-doanh-nghiep',
        'Giải pháp website chuyên nghiệp',
        'from',
        15000000,
        NULL,
        'Từ 15 triệu',
        '20-25 ngày',
        'Tư vấn ngay',
        NULL,
        1,
        2

    UNION ALL

    SELECT
        'Website tùy chỉnh',
        'website-tuy-chinh',
        'Giải pháp thiết kế theo yêu cầu riêng',
        'contact',
        NULL,
        NULL,
        'Liên hệ',
        'Theo yêu cầu',
        'Liên hệ',
        NULL,
        0,
        3
) AS p
WHERE pt.slug = 'thiet-ke-website';


-- =====================================================
-- 9. SAMPLE DATA: FEATURES
-- =====================================================

INSERT INTO pricing_features
(name, description, group_name, value_type, sort_order)
VALUES
('Thiết kế UI/UX riêng', 'Thiết kế giao diện website', 'Thiết kế', 'text', 1),
('Số lượng trang', 'Số trang website', 'Thiết kế', 'text', 2),
('Responsive', 'Tương thích thiết bị di động', 'Thiết kế', 'boolean', 3),
('Animation', 'Hiệu ứng chuyển động', 'Thiết kế', 'text', 4),
('Form liên hệ', 'Biểu mẫu liên hệ khách hàng', 'Chức năng', 'boolean', 5),
('SEO Onpage', 'Tối ưu SEO cơ bản', 'SEO', 'text', 6),
('Tối ưu tốc độ', 'Tối ưu hiệu suất tải trang', 'SEO', 'text', 7),
('CMS quản trị', 'Hệ thống quản trị nội dung', 'Quản trị', 'boolean', 8),
('Bán hàng', 'Chức năng bán hàng trực tuyến', 'Bán hàng', 'boolean', 9),
('Thanh toán online', 'Tích hợp thanh toán trực tuyến', 'Bán hàng', 'boolean', 10),
('Quản lý đơn hàng', 'Quản lý đơn hàng', 'Bán hàng', 'boolean', 11);


-- =====================================================
-- 10. SAMPLE DATA: PACKAGE FEATURES
-- =====================================================

INSERT INTO pricing_package_features
(
    package_id,
    feature_id,
    value_text,
    is_included
)
SELECT
    pp.id,
    pf.id,
    v.value_text,
    v.is_included
FROM (
    SELECT 'website-co-ban' AS package_slug,
           'Thiết kế UI/UX riêng' AS feature_name,
           'Điều chỉnh trên mẫu' AS value_text, 1 AS is_included
    UNION ALL
    SELECT 'website-co-ban', 'Số lượng trang', '5-7 trang', 1
    UNION ALL
    SELECT 'website-co-ban', 'Responsive', 'Có', 1
    UNION ALL
    SELECT 'website-co-ban', 'Animation', 'Cơ bản', 1
    UNION ALL
    SELECT 'website-co-ban', 'Form liên hệ', 'Có', 1
    UNION ALL
    SELECT 'website-co-ban', 'SEO Onpage', 'Cơ bản', 1
    UNION ALL
    SELECT 'website-co-ban', 'Tối ưu tốc độ', 'Cơ bản', 1
    UNION ALL
    SELECT 'website-co-ban', 'CMS quản trị', 'Có', 1
    UNION ALL
    SELECT 'website-co-ban', 'Bán hàng', NULL, 0
    UNION ALL
    SELECT 'website-co-ban', 'Thanh toán online', NULL, 0
    UNION ALL
    SELECT 'website-co-ban', 'Quản lý đơn hàng', NULL, 0

    UNION ALL

    SELECT 'website-doanh-nghiep', 'Thiết kế UI/UX riêng', 'Thiết kế riêng', 1
    UNION ALL
    SELECT 'website-doanh-nghiep', 'Số lượng trang', '7-12 trang', 1
    UNION ALL
    SELECT 'website-doanh-nghiep', 'Responsive', 'Có', 1
    UNION ALL
    SELECT 'website-doanh-nghiep', 'Animation', 'Nâng cao', 1
    UNION ALL
    SELECT 'website-doanh-nghiep', 'Form liên hệ', 'Có', 1
    UNION ALL
    SELECT 'website-doanh-nghiep', 'SEO Onpage', 'Nâng cao', 1
    UNION ALL
    SELECT 'website-doanh-nghiep', 'Tối ưu tốc độ', 'Nâng cao', 1
    UNION ALL
    SELECT 'website-doanh-nghiep', 'CMS quản trị', 'Có', 1
    UNION ALL
    SELECT 'website-doanh-nghiep', 'Bán hàng', NULL, 0
    UNION ALL
    SELECT 'website-doanh-nghiep', 'Thanh toán online', NULL, 0
    UNION ALL
    SELECT 'website-doanh-nghiep', 'Quản lý đơn hàng', NULL, 0

    UNION ALL

    SELECT 'website-tuy-chinh', 'Thiết kế UI/UX riêng', 'Theo yêu cầu', 1
    UNION ALL
    SELECT 'website-tuy-chinh', 'Số lượng trang', 'Không giới hạn theo phạm vi dự án', 1
    UNION ALL
    SELECT 'website-tuy-chinh', 'Responsive', 'Có', 1
    UNION ALL
    SELECT 'website-tuy-chinh', 'Animation', 'Theo yêu cầu', 1
    UNION ALL
    SELECT 'website-tuy-chinh', 'Form liên hệ', 'Có', 1
    UNION ALL
    SELECT 'website-tuy-chinh', 'SEO Onpage', 'Theo yêu cầu', 1
    UNION ALL
    SELECT 'website-tuy-chinh', 'Tối ưu tốc độ', 'Theo yêu cầu', 1
    UNION ALL
    SELECT 'website-tuy-chinh', 'CMS quản trị', 'Có', 1
    UNION ALL
    SELECT 'website-tuy-chinh', 'Bán hàng', NULL, 1
    UNION ALL
    SELECT 'website-tuy-chinh', 'Thanh toán online', NULL, 1
    UNION ALL
    SELECT 'website-tuy-chinh', 'Quản lý đơn hàng', NULL, 1
) AS v
INNER JOIN pricing_packages pp
    ON pp.slug = v.package_slug
INNER JOIN pricing_tables pt
    ON pt.id = pp.pricing_table_id
    AND pt.slug = 'thiet-ke-website'
INNER JOIN pricing_features pf
    ON pf.name = v.feature_name;


-- =====================================================
-- 11. VIEW: COMPLETE PRICING DATA
-- =====================================================

CREATE OR REPLACE VIEW v_pricing_details AS
SELECT
    pc.id AS category_id,
    pc.name AS category_name,
    pc.slug AS category_slug,

    pt.id AS pricing_table_id,
    pt.title AS pricing_title,
    pt.slug AS pricing_slug,

    pp.id AS package_id,
    pp.name AS package_name,
    pp.slug AS package_slug,
    pp.short_description,
    pp.price_type,
    pp.price_min,
    pp.price_max,
    pp.price_label,
    pp.currency,
    pp.duration,
    pp.button_text,
    pp.button_url,
    pp.is_featured,

    pf.id AS feature_id,
    pf.name AS feature_name,
    pf.group_name,
    pf.value_type,

    ppf.value_text,
    ppf.value_number,
    ppf.is_included

FROM pricing_categories pc

INNER JOIN pricing_tables pt
    ON pt.category_id = pc.id

INNER JOIN pricing_packages pp
    ON pp.pricing_table_id = pt.id

LEFT JOIN pricing_package_features ppf
    ON ppf.package_id = pp.id

LEFT JOIN pricing_features pf
    ON pf.id = ppf.feature_id;


-- =====================================================
-- 12. EXAMPLE QUERY
-- =====================================================

SELECT *
FROM v_pricing_details
WHERE pricing_slug = 'thiet-ke-website'
ORDER BY package_id, feature_id;


-- =====================================================
-- END OF FILE
-- =====================================================
