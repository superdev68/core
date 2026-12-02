USE ecommerce_v2;

-- =====================================================================
-- Bảng quản lý Banner (Hero Carousel trang chủ)
-- =====================================================================
CREATE TABLE IF NOT EXISTS banners (
    id            BIGINT        NOT NULL AUTO_INCREMENT,
    title         VARCHAR(255)  NOT NULL COMMENT 'Tiêu đề hiển thị trên banner',
    description   VARCHAR(1000) NULL     COMMENT 'Mô tả ngắn hiển thị trên banner',
    image_url     LONGTEXT      NOT NULL COMMENT 'Đường dẫn ảnh nền banner',
    link_url      VARCHAR(500)  NULL DEFAULT '/' COMMENT 'Đường dẫn khi nhấn vào banner',
    active        BOOLEAN       NOT NULL DEFAULT TRUE,
    display_order INT           NOT NULL DEFAULT 0,
    created_date  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    modified_date DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_date  DATETIME      NULL,
    PRIMARY KEY (id),
    KEY idx_banners_active_order (deleted_date, active, display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
