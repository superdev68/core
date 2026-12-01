USE ecommerce_v2;

-- =====================================================================
-- 1. Thêm trường Doanh nghiệp / Brand vào bảng contacts
-- =====================================================================
ALTER TABLE contacts
    ADD COLUMN company_name VARCHAR(255) NULL COMMENT 'Tên doanh nghiệp / brand' AFTER name;


-- =====================================================================
-- 2. Bảng danh mục dịch vụ cần tư vấn (quản lý động trong Admin)
-- =====================================================================
CREATE TABLE IF NOT EXISTS contact_services (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    code       VARCHAR(50)  NOT NULL COMMENT 'Mã cố định. VD: WEBSITE_DESIGN, SEO_CONTENT',
    name       VARCHAR(150) NOT NULL COMMENT 'Tên hiển thị trên form. VD: Thiết kế website',
    sort_order INT          NOT NULL DEFAULT 0,
    is_active  BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_contact_services_code (code),
    KEY idx_contact_services_active_sort (is_active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================================
-- 3. Bảng liên kết Contact <-> Dịch vụ (hỗ trợ chọn 1 hoặc nhiều dịch vụ)
--    Lưu ý: contacts.id là BIGINT (signed) nên contact_id dùng BIGINT cho khớp FK
-- =====================================================================
CREATE TABLE IF NOT EXISTS contact_service_mappings (
    contact_id BIGINT NOT NULL,
    service_id BIGINT NOT NULL,
    PRIMARY KEY (contact_id, service_id),
    KEY idx_csm_service_id (service_id),
    CONSTRAINT fk_csm_contact
        FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE CASCADE,
    CONSTRAINT fk_csm_service
        FOREIGN KEY (service_id) REFERENCES contact_services(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================================
-- 4. Dữ liệu mẫu đúng theo form giao diện
-- =====================================================================
INSERT INTO contact_services (code, name, sort_order, is_active) VALUES
('WEBSITE_DESIGN',    'Thiết kế website',     1, TRUE),
('SEO_CONTENT',       'SEO & Content',        2, TRUE),
('DIGITAL_MARKETING', 'Digital Marketing',    3, TRUE),
('BRAND_IDENTITY',    'Nhận diện thương hiệu', 4, TRUE),
('OTHER',             'Khác',                 5, TRUE);
