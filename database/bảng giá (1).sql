-- 1. Bảng các gói thiết kế website
CREATE TABLE pricing_plans (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(160) NOT NULL UNIQUE,
    summary TEXT NULL,
    price_amount DECIMAL(14, 2) NULL COMMENT 'Giá số để lọc/sắp xếp (VNĐ)',
    price_max_amount DECIMAL(14, 2) NULL COMMENT 'Giá trần nếu là khoảng giá',
    price_display VARCHAR(100) NOT NULL COMMENT 'VD: Từ 4.900.000đ hoặc 15 – 35 triệu',
    delivery_time VARCHAR(100) NULL COMMENT 'VD: Sau 5–7 ngày hoặc Từ 35 ngày, tuỳ phạm vi',
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_contact_only BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Bảng các hạng mục / tiêu chí trong bảng so sánh
CREATE TABLE pricing_features (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    feature_key VARCHAR(80) NOT NULL UNIQUE,
    label VARCHAR(150) NOT NULL COMMENT 'VD: Chi phí, Thiết kế UI/UX riêng, Số trang, Responsive',
    value_type ENUM('boolean', 'text', 'number_range') NOT NULL DEFAULT 'text',
    sort_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

-- 3. Bảng liên kết giá trị hạng mục cho từng gói
CREATE TABLE plan_feature_values (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    plan_id BIGINT UNSIGNED NOT NULL,
    feature_id BIGINT UNSIGNED NOT NULL,
    bool_value BOOLEAN NULL COMMENT 'Dùng khi value_type = boolean',
    text_value VARCHAR(255) NULL COMMENT 'Dùng khi hiển thị text/khoảng giá trị',
    sort_order INT NOT NULL DEFAULT 0,
    UNIQUE KEY uq_plan_feature (plan_id, feature_id),
    CONSTRAINT fk_pfv_plan FOREIGN KEY (plan_id) REFERENCES pricing_plans(id) ON DELETE CASCADE,
    CONSTRAINT fk_pfv_feature FOREIGN KEY (feature_id) REFERENCES pricing_features(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Bảng ưu đãi / quyền lợi đi kèm gói
CREATE TABLE plan_perks (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    plan_id BIGINT UNSIGNED NOT NULL,
    perk_text VARCHAR(255) NOT NULL COMMENT 'VD: Tặng hosting 1 năm, Tối ưu SEO nền tảng',
    sort_order INT NOT NULL DEFAULT 0,
    CONSTRAINT fk_perks_plan FOREIGN KEY (plan_id) REFERENCES pricing_plans(id) ON DELETE CASCADE
) ENGINE=InnoDB;

INSERT INTO pricing_plans (code, name, slug, summary, price_amount, price_max_amount, price_display, delivery_time, is_featured, is_contact_only, sort_order)
VALUES
('BASIC_TEMPLATE', 'Website cơ bản / Website mẫu', 'website-co-ban', 'Lên sóng nhanh trên mẫu có sẵn, cấu trúc rõ ràng và form liên hệ sẵn sàng đón khách.', 4900000, NULL, 'Từ 4.900.000đ', 'Lên sóng sau 5–7 ngày', FALSE, FALSE, 1),
('ECOMMERCE', 'Website bán hàng', 'website-ban-hang', 'Thiết kế giao diện riêng theo bài toán kinh doanh và tối ưu chuyển đổi.', 15000000, 35000000, '15 – 35 triệu', 'Từ 35 ngày, tuỳ phạm vi', TRUE, FALSE, 2);

INSERT INTO pricing_features (feature_key, label, value_type, sort_order)
VALUES
('ui_ux', 'Thiết kế UI/UX riêng', 'text', 1),
('page_count', 'Số trang', 'number_range', 2),
('responsive', 'Responsive', 'boolean', 3),
('basic_seo', 'Tối ưu SEO nền tảng', 'boolean', 4),
('admin_guide', 'Hướng dẫn quản trị', 'boolean', 5);

-- Gán giá trị cho Website cơ bản (id=1) và Website bán hàng (id=2)
INSERT INTO plan_feature_values (plan_id, feature_id, bool_value, text_value, sort_order)
VALUES
(1, 1, NULL, 'Điều chỉnh trên mẫu', 1),
(1, 2, NULL, '5 – 7', 2),
(1, 3, TRUE, 'Có', 3),
(1, 4, TRUE, 'Có', 4),
(1, 5, TRUE, 'Có', 5),
(2, 1, TRUE, 'Có', 1),
(2, 2, NULL, '10 – 20', 2),
(2, 3, TRUE, 'Có', 3),
(2, 4, TRUE, 'Có', 4),
(2, 5, TRUE, 'Có', 5);

INSERT INTO plan_perks (plan_id, perk_text, sort_order)
VALUES
(1, 'Tặng hosting 1 năm', 1),
(1, 'Tối ưu SEO nền tảng & hướng dẫn quản trị', 2),
(2, 'Tối ưu SEO nền tảng & hướng dẫn quản trị', 1);