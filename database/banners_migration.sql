USE ecommerce_v2;

-- =====================================================================
-- 1. Bảng quản lý Banner (Hero Carousel trang chủ)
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

-- =====================================================================
-- 2. Dữ liệu mẫu đúng theo mock/slider.js & locales/vi.ts ban đầu
-- =====================================================================
INSERT INTO banners (title, description, image_url, link_url, active, display_order) VALUES
(
    'Trải nghiệm tuyệt vời nhất',
    'Chúng tôi mang đến trải nghiệm tốt nhất với những thương hiệu nổi tiếng. Với chế độ bảo hành 18 tháng, bạn có thể hoàn toàn yên tâm khi lựa chọn.',
    '/images/slider-img/digital-banner.webp',
    '/',
    TRUE,
    1
),
(
    'Đa dạng sự lựa chọn',
    'Khi vẻ đẹp kết hợp cùng tính tiện dụng, chúng tôi chuyên cung cấp các sản phẩm văn phòng phẩm và bộ dụng cụ văn phòng đẹp mắt, chất lượng cao.',
    '/images/slider-img/stationery-banner.webp',
    '/',
    TRUE,
    2
),
(
    'Giải trí và phát triển khả năng sáng tạo',
    'Các sản phẩm chất lượng cao, an toàn và chống dị ứng, mang đến những khoảnh khắc vui vẻ.',
    '/images/slider-img/toy-banner.webp',
    '/',
    TRUE,
    3
),
(
    'Không gian sống hiện đại',
    'Tận hưởng những khoảnh khắc hạnh phúc và bình yên bên những người thân yêu với các sản phẩm được thiết kế theo những xu hướng mới nhất và nổi bật nhất.',
    '/images/slider-img/house-banner.webp',
    '/',
    TRUE,
    4
),
(
    'Vẻ đẹp và sự thoải mái',
    'Bạn sẽ tìm thấy những chất liệu tốt nhất, thiết kế thời thượng nhất và các thương hiệu nổi tiếng với mức giá hợp lý. Hãy luôn tự tin và nổi bật giữa đám đông.',
    '/images/slider-img/fashion-banner.webp',
    '/',
    TRUE,
    5
),
(
    'Tôn lên vẻ đẹp của bạn',
    'Sản phẩm không gây dị ứng, phù hợp với mọi loại da. Các sản phẩm từ những thương hiệu nổi tiếng thế giới, được giới thiệu với tiêu chuẩn chất lượng cao.',
    '/images/slider-img/beauty-banner.webp',
    '/',
    TRUE,
    6
);
