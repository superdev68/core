-- =====================================================================
-- MODULE BẢNG GIÁ (pricing) — MySQL 8.0.16+ / MariaDB 10.2+
-- Cấu trúc:  pricing_tables (1 bảng giá = 1 khối trên 1 trang)
--              └─ pricing_plans (các gói / cột giá)
--                   └─ pricing_plan_items (bullet "hạng mục bao gồm" + quà tặng)
-- Dữ liệu mẫu bám theo:
--   * /dich-vu/thiet-ke-website/            → WEBSITE_DESIGN
--   * /dich-vu/thiet-ke-website-ban-hang/   → WEBSITE_ECOMMERCE
-- Quy ước: sort_order đặt theo bước 10 (10, 20, 30...) để chèn xen kẽ dễ dàng.
-- =====================================================================

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- (Tuỳ chọn) Dọn schema cũ. CHỈ bật ở môi trường dev khi dữ liệu cũ là data mẫu.
-- ---------------------------------------------------------------------
-- DROP TABLE IF EXISTS plan_perks;
-- DROP TABLE IF EXISTS plan_feature_values;
-- DROP TABLE IF EXISTS pricing_features;
-- DROP TABLE IF EXISTS pricing_plan_items;
-- DROP TABLE IF EXISTS pricing_plans;
-- DROP TABLE IF EXISTS pricing_tables;


-- =====================================================================
-- 1. pricing_tables — mỗi bảng giá là một khối hiển thị trên một trang
-- =====================================================================
CREATE TABLE pricing_tables (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    code        VARCHAR(50)  NOT NULL COMMENT 'Khoá cố định để BE/FE gọi. VD: WEBSITE_DESIGN',
    name        VARCHAR(150) NOT NULL COMMENT 'Nhãn nhỏ phía trên tiêu đề. VD: Bảng giá thiết kế website',
    heading     VARCHAR(255) NULL     COMMENT 'Tiêu đề H2 của khối bảng giá',
    description TEXT         NULL     COMMENT 'Đoạn mô tả ngắn dưới tiêu đề',
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_pricing_tables_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================================
-- 2. pricing_plans — mỗi gói là một thẻ / một cột trong bảng giá
-- =====================================================================
CREATE TABLE pricing_plans (
    id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    pricing_table_id BIGINT UNSIGNED NOT NULL,
    code             VARCHAR(50)  NOT NULL COMMENT 'Duy nhất trong 1 bảng giá. VD: BASIC, BUSINESS',
    name             VARCHAR(150) NOT NULL COMMENT 'VD: Website cơ bản',
    tagline          VARCHAR(255) NULL     COMMENT 'Dòng định hướng. VD: Lên sóng nhanh trên mẫu có sẵn',
    description      TEXT         NULL     COMMENT 'Đoạn "phù hợp với..." ',

    badge_text       VARCHAR(50)  NULL     COMMENT 'Nhãn nổi bật. VD: Được chọn nhiều nhất',
    is_featured      BOOLEAN      NOT NULL DEFAULT FALSE COMMENT 'Gói được làm nổi bật / dùng để lọc gói chủ lực',

    -- Giá: lưu số + kiểu, FE tự format (Intl.NumberFormat('vi-VN')). Không lưu chuỗi hiển thị.
    price_type       ENUM('from','fixed','range','contact') NOT NULL DEFAULT 'from'
                     COMMENT 'from: "Từ X" | fixed: đúng X | range: X – Y | contact: liên hệ báo giá',
    price_min        BIGINT UNSIGNED NULL  COMMENT 'Giá (VNĐ không có phần thập phân). Dùng để lọc/sắp xếp/JSON-LD',
    price_max        BIGINT UNSIGNED NULL  COMMENT 'Chỉ dùng khi price_type = range',
    currency         CHAR(3)      NOT NULL DEFAULT 'VND',
    price_label      VARCHAR(100) NULL     COMMENT 'Text thay cho số tiền khi price_type = contact. VD: Liên hệ báo giá',

    delivery_text    VARCHAR(150) NULL     COMMENT 'VD: Lên sóng sau 5–7 ngày | Từ 35 ngày, tuỳ phạm vi',

    cta_label        VARCHAR(100) NULL     COMMENT 'VD: Chọn mẫu & bắt đầu',
    cta_url          VARCHAR(500) NULL     COMMENT 'URL hoặc anchor (#form-contact-footer, #js-project)',

    sort_order       INT          NOT NULL DEFAULT 0,
    is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY uq_pricing_plans_code (pricing_table_id, code),
    KEY idx_pricing_plans_list (pricing_table_id, is_active, sort_order),
    CONSTRAINT fk_pricing_plans_table
        FOREIGN KEY (pricing_table_id) REFERENCES pricing_tables(id) ON DELETE CASCADE,
    CONSTRAINT chk_pricing_plans_price CHECK (
        price_type = 'contact'
        OR (price_type IN ('from','fixed') AND price_min IS NOT NULL)
        OR (price_type = 'range' AND price_min IS NOT NULL AND price_max IS NOT NULL AND price_max >= price_min)
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================================
-- 3. pricing_plan_items — danh sách bullet trong thẻ gói
--    item_type = 'feature' → hạng mục bao gồm (✓ ...)
--    item_type = 'bonus'   → quà tặng / ưu đãi đi kèm (Tặng hosting 1 năm...)
-- =====================================================================
CREATE TABLE pricing_plan_items (
    id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    plan_id    BIGINT UNSIGNED NOT NULL,
    item_type  ENUM('feature','bonus') NOT NULL DEFAULT 'feature',
    content    VARCHAR(255) NOT NULL,
    sort_order INT          NOT NULL DEFAULT 0,
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_pricing_plan_items_list (plan_id, item_type, sort_order),
    CONSTRAINT fk_pricing_plan_items_plan
        FOREIGN KEY (plan_id) REFERENCES pricing_plans(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================================
-- DỮ LIỆU MẪU
-- =====================================================================

-- ---------- Bảng giá 1: Thiết kế website ----------
INSERT INTO pricing_tables (code, name, heading, description) VALUES
('WEBSITE_DESIGN',
 'Bảng giá thiết kế website',
 'Minh bạch từng hạng mục, đúng với giá trị bạn nhận về',
 'Không phát sinh chi phí ẩn. Mỗi gói đã bao gồm thiết kế, lập trình, tối ưu SEO nền tảng và hướng dẫn quản trị — chọn mức đầu tư phù hợp với giai đoạn của doanh nghiệp.');
SET @tbl_design = LAST_INSERT_ID();

-- Gói 1: Website cơ bản
INSERT INTO pricing_plans
    (pricing_table_id, code, name, tagline, description, badge_text, is_featured,
     price_type, price_min, price_max, price_label, delivery_text, cta_label, cta_url, sort_order)
VALUES
    (@tbl_design, 'BASIC', 'Website cơ bản', 'Lên sóng nhanh trên mẫu có sẵn',
     'Giải pháp cho doanh nghiệp cần hiện diện chuyên nghiệp ngay: cấu trúc nội dung rõ ràng, trải nghiệm mượt và form liên hệ sẵn sàng đón khách.',
     NULL, FALSE,
     'from', 4900000, NULL, NULL, 'Lên sóng sau 5–7 ngày',
     'Chọn mẫu & bắt đầu', 'https://sdn.agency/mau-website/', 10);
SET @plan_basic = LAST_INSERT_ID();

-- Gói 2: Website doanh nghiệp
INSERT INTO pricing_plans
    (pricing_table_id, code, name, tagline, description, badge_text, is_featured,
     price_type, price_min, price_max, price_label, delivery_text, cta_label, cta_url, sort_order)
VALUES
    (@tbl_design, 'BUSINESS', 'Website doanh nghiệp', 'Thiết kế riêng theo thương hiệu',
     'Dành cho thương hiệu muốn một website giới thiệu chuyên nghiệp, giao diện riêng, hành trình người dùng được tính toán để biến lượt xem thành liên hệ.',
     'Được chọn nhiều nhất', TRUE,
     'from', 15000000, NULL, NULL, 'Hoàn thành trong 20–25 ngày',
     'Trao đổi cùng SDN', '#form-contact-footer', 20);
SET @plan_business = LAST_INSERT_ID();

-- Gói 3: Giải pháp tuỳ chỉnh (không công bố giá)
INSERT INTO pricing_plans
    (pricing_table_id, code, name, tagline, description, badge_text, is_featured,
     price_type, price_min, price_max, price_label, delivery_text, cta_label, cta_url, sort_order)
VALUES
    (@tbl_design, 'CUSTOM', 'Giải pháp tuỳ chỉnh', 'Thương mại điện tử, hệ thống, tính năng đặc thù',
     'Cho dự án cần giải pháp riêng: bán hàng online, quản lý đơn hàng, tích hợp hệ thống hoặc trải nghiệm tương tác nâng cao. Báo giá theo phạm vi thực tế.',
     NULL, FALSE,
     'contact', NULL, NULL, 'Liên hệ báo giá', 'Từ 35 ngày, tuỳ phạm vi',
     'Trao đổi cùng SDN', '#js-project', 30);
SET @plan_custom = LAST_INSERT_ID();

INSERT INTO pricing_plan_items (plan_id, item_type, content, sort_order) VALUES
-- Website cơ bản
(@plan_basic,    'bonus',   'Tặng hosting 1 năm',                         10),
(@plan_basic,    'feature', 'Giao diện đẹp, chuẩn SEO trên mẫu có sẵn',   10),
(@plan_basic,    'feature', 'Responsive desktop & mobile',                20),
(@plan_basic,    'feature', 'Tối ưu trải nghiệm cơ bản',                  30),
(@plan_basic,    'feature', 'Form liên hệ',                               40),
(@plan_basic,    'feature', 'Bàn giao & hướng dẫn sử dụng',               50),
-- Website doanh nghiệp
(@plan_business, 'bonus',   'Tặng hosting 1 năm',                         10),
(@plan_business, 'feature', 'Thiết kế riêng giao diện website',           10),
(@plan_business, 'feature', 'Tối ưu hành trình người dùng',               20),
(@plan_business, 'feature', 'Responsive toàn bộ thiết bị',                30),
(@plan_business, 'feature', 'Animation & interaction cơ bản',             40),
(@plan_business, 'feature', 'Hệ thống quản trị nội dung',                 50),
(@plan_business, 'feature', 'Tối ưu tốc độ & SEO cơ bản',                 60),
-- Giải pháp tuỳ chỉnh
(@plan_custom,   'bonus',   'Tặng hosting 1 năm',                         10),
(@plan_custom,   'feature', 'Phân tích & định hướng giải pháp',           10),
(@plan_custom,   'feature', 'Thiết kế UX/UI chuyên sâu',                  20),
(@plan_custom,   'feature', 'Ecommerce / Landing page / System',          30),
(@plan_custom,   'feature', 'Animation & interaction nâng cao',           40),
(@plan_custom,   'feature', 'Tối ưu hiệu suất & trải nghiệm',             50),
(@plan_custom,   'feature', 'Đồng hành phát triển dài hạn',               60);


-- ---------- Bảng giá 2: Thiết kế website bán hàng ----------
INSERT INTO pricing_tables (code, name, heading, description) VALUES
('WEBSITE_ECOMMERCE',
 'Bảng giá thiết kế website bán hàng',
 'Chi phí minh bạch, chọn gói theo quy mô bán hàng',
 'Giá trọn gói, công bố từ đầu. Mỗi gói đã gồm giao diện, giỏ hàng – thanh toán, trang quản trị và hướng dẫn vận hành. Giá cuối phụ thuộc số lượng sản phẩm và tính năng bạn cần.');
SET @tbl_ecom = LAST_INSERT_ID();

INSERT INTO pricing_plans
    (pricing_table_id, code, name, tagline, description, badge_text, is_featured,
     price_type, price_min, price_max, price_label, delivery_text, cta_label, cta_url, sort_order)
VALUES
    (@tbl_ecom, 'STARTUP', 'Start-up', 'Mở cửa hàng online nhanh trên mẫu có sẵn',
     'Phù hợp shop mới bắt đầu bán online hoặc muốn rời sàn từng bước: đủ tính năng để nhận đơn ngay, chi phí đầu tư thấp.',
     NULL, FALSE,
     'from', 4900000, NULL, NULL, 'Lên sóng sau 5–7 ngày',
     'Chọn mẫu & bắt đầu', 'https://sdn.agency/mau-website/', 10);
SET @plan_startup = LAST_INSERT_ID();

INSERT INTO pricing_plans
    (pricing_table_id, code, name, tagline, description, badge_text, is_featured,
     price_type, price_min, price_max, price_label, delivery_text, cta_label, cta_url, sort_order)
VALUES
    (@tbl_ecom, 'PREMIUM', 'Premium', 'Bán hàng chuyên nghiệp, sẵn sàng chạy quảng cáo',
     'Dành cho thương hiệu đã có lượng đơn ổn định, cần thanh toán online, vận chuyển tự động và đo lường đầy đủ để mở rộng quảng cáo.',
     'Chọn nhiều nhất', TRUE,
     'from', 11900000, NULL, NULL, 'Hoàn thành trong 7–15 ngày',
     'Trao đổi cùng SDN', '#form-contact-footer', 20);
SET @plan_premium = LAST_INSERT_ID();

INSERT INTO pricing_plans
    (pricing_table_id, code, name, tagline, description, badge_text, is_featured,
     price_type, price_min, price_max, price_label, delivery_text, cta_label, cta_url, sort_order)
VALUES
    (@tbl_ecom, 'ENTERPRISE', 'Enterprise', 'Thiết kế riêng cho hệ thống bán hàng lớn',
     'Cho doanh nghiệp có nhiều danh mục, nhiều nhóm khách hoặc dữ liệu cần chuyển từ web cũ, từ sàn: thiết kế riêng từ Figma, tính năng theo quy trình của bạn.',
     NULL, FALSE,
     'from', 25000000, NULL, NULL, 'Hoàn thành trong 20–30 ngày',
     'Trao đổi cùng SDN', '#js-project', 30);
SET @plan_enterprise = LAST_INSERT_ID();

INSERT INTO pricing_plan_items (plan_id, item_type, content, sort_order) VALUES
-- Start-up
(@plan_startup,    'bonus',   'Tặng 2 banner thiết kế sẵn',                10),
(@plan_startup,    'feature', 'Giao diện chuẩn SEO trên mẫu có sẵn',       10),
(@plan_startup,    'feature', 'Giỏ hàng, đặt hàng, thanh toán COD',        20),
(@plan_startup,    'feature', 'Responsive desktop & mobile',               30),
(@plan_startup,    'feature', 'Quản lý sản phẩm và đơn hàng',              40),
(@plan_startup,    'feature', 'Bàn giao & hướng dẫn quản trị',             50),
-- Premium
(@plan_premium,    'bonus',   'Tặng hosting 4GB, SSL và 2 banner',         10),
(@plan_premium,    'feature', 'Tuỳ chỉnh giao diện theo thương hiệu',      10),
(@plan_premium,    'feature', 'Thanh toán VietQR, VNPay, MoMo',            20),
(@plan_premium,    'feature', 'Kết nối đơn vị vận chuyển',                 30),
(@plan_premium,    'feature', 'Mã giảm giá, sản phẩm liên quan',           40),
(@plan_premium,    'feature', 'Tối ưu tốc độ & SEO sản phẩm',              50),
(@plan_premium,    'feature', 'Gắn mã đo lường quảng cáo',                 60),
-- Enterprise
(@plan_enterprise, 'bonus',   'Tặng VPS, SSL và bộ banner',                10),
(@plan_enterprise, 'feature', 'Thiết kế giao diện riêng trên Figma',       10),
(@plan_enterprise, 'feature', 'Bộ lọc sản phẩm nâng cao',                  20),
(@plan_enterprise, 'feature', 'Tài khoản khách hàng, lịch sử đơn',         30),
(@plan_enterprise, 'feature', 'Chuyển dữ liệu từ web cũ hoặc sàn',         40),
(@plan_enterprise, 'feature', 'Phân quyền quản trị nhiều cấp',             50),
(@plan_enterprise, 'feature', 'Tích hợp theo yêu cầu',                     60);


-- =====================================================================
-- TRUY VẤN MẪU CHO BE (2 query, không N+1, dễ cache)
-- Thay 'WEBSITE_DESIGN' bằng code của bảng giá cần hiển thị.
-- =====================================================================

-- Query 1: khối bảng giá + danh sách gói (đã sắp xếp)
-- SELECT t.code AS table_code, t.name AS table_name, t.heading, t.description AS table_description,
--        p.id, p.code, p.name, p.tagline, p.description,
--        p.badge_text, p.is_featured,
--        p.price_type, p.price_min, p.price_max, p.currency, p.price_label,
--        p.delivery_text, p.cta_label, p.cta_url
-- FROM pricing_tables t
-- JOIN pricing_plans  p ON p.pricing_table_id = t.id AND p.is_active = TRUE
-- WHERE t.code = 'WEBSITE_DESIGN' AND t.is_active = TRUE
-- ORDER BY p.sort_order, p.id;

-- Query 2: toàn bộ bullet của các gói đó (BE group theo plan_id rồi theo item_type)
-- SELECT i.plan_id, i.item_type, i.content
-- FROM pricing_plan_items i
-- JOIN pricing_plans  p ON p.id = i.plan_id AND p.is_active = TRUE
-- JOIN pricing_tables t ON t.id = p.pricing_table_id
-- WHERE t.code = 'WEBSITE_DESIGN' AND t.is_active = TRUE
-- ORDER BY i.plan_id, i.item_type, i.sort_order, i.id;


-- =====================================================================
-- MỞ RỘNG SAU NÀY (không cần sửa 3 bảng trên)
-- Khi cần bảng so sánh ✓/✗ căn hàng giữa các gói:
--   CREATE TABLE pricing_features (
--       id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
--       pricing_table_id BIGINT UNSIGNED NOT NULL,
--       label VARCHAR(150) NOT NULL,
--       sort_order INT NOT NULL DEFAULT 0,
--       FOREIGN KEY (pricing_table_id) REFERENCES pricing_tables(id) ON DELETE CASCADE
--   );
--   ALTER TABLE pricing_plan_items
--       ADD COLUMN feature_id BIGINT UNSIGNED NULL AFTER item_type,
--       ADD CONSTRAINT fk_items_feature FOREIGN KEY (feature_id) REFERENCES pricing_features(id) ON DELETE SET NULL;
-- Các cột/bảng khác (đa ngôn ngữ, lịch sử giá, giá theo kỳ...) cũng thêm theo kiểu này.
-- =====================================================================
