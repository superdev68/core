USE ecommerce_v2;

-- 1. Bảng tác giả
CREATE TABLE IF NOT EXISTS authors (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(100) NOT NULL,
  avatar_url   VARCHAR(500) NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_date DATETIME NULL DEFAULT NULL
);

-- 2. Bảng danh mục blog (hỗ trợ danh mục cha - con)
-- Đặt tên blog_categories để tránh xung đột với bảng categories của sản phẩm trong ecommerce_v2
CREATE TABLE IF NOT EXISTS blog_categories (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  parent_id    BIGINT UNSIGNED NULL,
  name         VARCHAR(150) NOT NULL,
  slug         VARCHAR(160) NOT NULL UNIQUE,
  description  VARCHAR(500) NULL,
  sort_order   INT NOT NULL DEFAULT 0,
  deleted_date DATETIME NULL DEFAULT NULL,
  CONSTRAINT fk_blog_cat_parent FOREIGN KEY (parent_id) REFERENCES blog_categories(id) ON DELETE SET NULL
);

-- 3. Bảng bài viết
CREATE TABLE IF NOT EXISTS posts (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id   BIGINT UNSIGNED NOT NULL,
  author_id     BIGINT UNSIGNED NULL,
  title         VARCHAR(255) NOT NULL,
  slug          VARCHAR(270) NOT NULL UNIQUE,
  excerpt       VARCHAR(500) NULL,
  content       MEDIUMTEXT NOT NULL,
  thumbnail_url VARCHAR(500) NULL,
  read_minutes  SMALLINT UNSIGNED NULL,
  status        ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
  view_count    INT UNSIGNED NOT NULL DEFAULT 0,
  share_count   INT UNSIGNED NOT NULL DEFAULT 0,   -- denormalized từ share_events
  published_at  DATETIME NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_date  DATETIME NULL DEFAULT NULL,
  CONSTRAINT fk_post_cat    FOREIGN KEY (category_id) REFERENCES blog_categories(id),
  CONSTRAINT fk_post_author FOREIGN KEY (author_id)   REFERENCES authors(id) ON DELETE SET NULL,
  -- Bài mới nhất toàn blog
  INDEX idx_status_pub (status, published_at DESC),
  -- Bài mới nhất theo danh mục
  INDEX idx_cat_status_pub (category_id, status, published_at DESC),
  FULLTEXT KEY ft_title_excerpt (title, excerpt)
);

-- 4. Bảng Tag
CREATE TABLE IF NOT EXISTS tags (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(100) NOT NULL,
  slug         VARCHAR(120) NOT NULL UNIQUE,
  deleted_date DATETIME NULL DEFAULT NULL
);

-- 5. Bảng liên kết bài viết - tag (n - n)
CREATE TABLE IF NOT EXISTS post_tags (
  post_id      BIGINT UNSIGNED NOT NULL,
  tag_id       BIGINT UNSIGNED NOT NULL,
  deleted_date DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (post_id, tag_id),
  INDEX idx_tag_post (tag_id, post_id),
  CONSTRAINT fk_pt_post FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  CONSTRAINT fk_pt_tag  FOREIGN KEY (tag_id)  REFERENCES tags(id)  ON DELETE CASCADE
);

-- 6. Bài viết liên quan (chọn tay / cache kết quả tự tính)
CREATE TABLE IF NOT EXISTS related_posts (
  post_id         BIGINT UNSIGNED NOT NULL,
  related_post_id BIGINT UNSIGNED NOT NULL,
  sort_order      SMALLINT NOT NULL DEFAULT 0,
  deleted_date    DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (post_id, related_post_id),
  CONSTRAINT chk_not_self CHECK (post_id <> related_post_id),
  CONSTRAINT fk_rp_post    FOREIGN KEY (post_id)         REFERENCES posts(id) ON DELETE CASCADE,
  CONSTRAINT fk_rp_related FOREIGN KEY (related_post_id) REFERENCES posts(id) ON DELETE CASCADE
);

-- 7. Lượt chia sẻ
CREATE TABLE IF NOT EXISTS share_events (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  post_id      BIGINT UNSIGNED NOT NULL,
  channel      ENUM('facebook','zalo','linkedin','x','copy_link','email','other') NOT NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_date DATETIME NULL DEFAULT NULL,
  INDEX idx_post_channel (post_id, channel),
  CONSTRAINT fk_share_post FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);

-- ===================== QUERY MẪU =====================

-- 1) Bài viết mới nhất (trang chủ blog)
-- SELECT id, title, slug, thumbnail_url, excerpt, read_minutes, published_at
-- FROM posts
-- WHERE status = 'published' AND published_at <= NOW()
-- ORDER BY published_at DESC
-- LIMIT 8;

-- 2) Bài viết theo danh mục (có phân trang)
-- SELECT p.* FROM posts p
-- JOIN blog_categories c ON c.id = p.category_id
-- WHERE c.slug = 'tin-tuc-cong-nghe' AND p.status = 'published'
-- ORDER BY p.published_at DESC
-- LIMIT 8 OFFSET 0;

-- 3) Bài liên quan: ưu tiên chọn tay, thiếu thì lấy theo số tag chung + cùng danh mục
-- (SELECT p.id, p.title, p.slug, 1000 - rp.sort_order AS score
--    FROM related_posts rp JOIN posts p ON p.id = rp.related_post_id
--   WHERE rp.post_id = :post_id AND p.status = 'published')
-- UNION ALL
-- (SELECT p.id, p.title, p.slug,
--         COUNT(pt2.tag_id) * 10 + (p.category_id = :category_id) AS score
--    FROM post_tags pt1
--    JOIN post_tags pt2 ON pt2.tag_id = pt1.tag_id AND pt2.post_id <> pt1.post_id
--    JOIN posts p ON p.id = pt2.post_id AND p.status = 'published'
--   WHERE pt1.post_id = :post_id
--   GROUP BY p.id)
-- ORDER BY score DESC
-- LIMIT 4;

-- 4) Bài theo tag
-- SELECT p.* FROM tags t
-- JOIN post_tags pt ON pt.tag_id = t.id
-- JOIN posts p ON p.id = pt.post_id AND p.status = 'published'
-- WHERE t.slug = 'macbook-pro'
-- ORDER BY p.published_at DESC;

-- 5) Ghi nhận chia sẻ (trong 1 transaction)
-- INSERT INTO share_events (post_id, channel) VALUES (:post_id, 'facebook');
-- UPDATE posts SET share_count = share_count + 1 WHERE id = :post_id;

-- ===================== DỮ LIỆU MẪU BAN ĐẦU =====================

INSERT IGNORE INTO authors (id, name, avatar_url) VALUES
(1, 'Admin BanMacbook', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'),
(2, 'Chuyên Gia Công Nghệ', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150');

INSERT IGNORE INTO blog_categories (id, parent_id, name, slug, description, sort_order) VALUES
(1, NULL, 'Tin tức công nghệ', 'tin-tuc-cong-nghe', 'Cập nhật tin tức công nghệ mới nhất về Apple, MacBook và laptop', 1),
(2, NULL, 'Đánh giá & Review', 'danh-gia-review', 'Đánh giá chi tiết các dòng MacBook, phụ kiện và phần mềm', 2),
(3, NULL, 'Thủ thuật & Hướng dẫn', 'thu-thuat-huong-dan', 'Mẹo sử dụng macOS, tối ưu pin và hiệu năng MacBook', 3);

INSERT IGNORE INTO tags (id, name, slug) VALUES
(1, 'MacBook Pro', 'macbook-pro'),
(2, 'MacBook Air', 'macbook-air'),
(3, 'Apple M3', 'apple-m3'),
(4, 'Mẹo macOS', 'meo-macos'),
(5, 'Pin MacBook', 'pin-macbook');

INSERT IGNORE INTO posts (id, category_id, author_id, title, slug, excerpt, content, thumbnail_url, read_minutes, status, view_count, share_count, published_at) VALUES
(1, 1, 1, 'Đánh giá MacBook Pro M3: Đỉnh cao hiệu năng cho lập trình viên và sáng tạo nội dung',
'danh-gia-macbook-pro-m3-dinh-cao-hieu-nang',
'MacBook Pro thế hệ mới với chip Apple Silicon M3 mang lại bước nhảy vọt về hiệu suất đồ họa, thời lượng pin ấn tượng lên đến 22 tiếng và màn hình Liquid Retina XDR xuất sắc.',
'<h2>1. Giới thiệu tổng quan về MacBook Pro M3</h2>
<p>MacBook Pro M3 là bước tiến lớn của Apple trong việc tối ưu hóa hiệu năng và điện năng tiêu thụ. Với tiến trình 3nm tiên tiến, vi xử lý M3 không chỉ mạnh mẽ hơn về CPU mà còn sở hữu kiến trúc GPU hoàn toàn mới với Dynamic Caching, Mesh Shading và Ray Tracing phần cứng.</p>

<img src="https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=1000" alt="MacBook Pro M3" style="width:100%; border-radius: 12px; margin: 20px 0;" />

<h2>2. Hiệu năng thực tế qua các bài test nặng</h2>
<p>Khi biên dịch các dự án lập trình lớn (Java Spring Boot, Docker containers, Next.js), chip M3 thể hiện tốc độ đáng kinh ngạc. Nhiệt độ máy luôn mát mẻ và quạt tản nhiệt gần như không bao giờ phải quay ở mức tối đa.</p>
<ul>
  <li><strong>CPU:</strong> Xử lý đa luồng nhanh hơn 20% so với thế hệ M2 tiền nhiệm.</li>
  <li><strong>GPU:</strong> Hỗ trợ Dynamic Caching giúp phân bổ bộ nhớ GPU tối ưu theo thời gian thực.</li>
  <li><strong>Màn hình:</strong> Liquid Retina XDR độ sáng tối đa 1600 nits cho nội dung HDR, tần số quét ProMotion 120Hz mượt mà.</li>
</ul>

<h2>3. Thời lượng pin kỷ lục</h2>
<p>Bạn hoàn toàn có thể yên tâm làm việc trọn vẹn cả ngày dài mà không cần mang theo củ sạc. Trong bài thử nghiệm thực tế với công việc văn phòng, xem video và lướt web, máy đạt tới gần 18 tiếng liên tục.</p>

<h2>4. Kết luận</h2>
<p>MacBook Pro M3 là sự đầu tư xứng đáng cho bất kỳ ai tìm kiếm một cỗ máy làm việc bền bỉ, sang trọng và mạnh mẽ hàng đầu hiện nay.</p>',
'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800', 5, 'published', 152, 12, NOW()),

(2, 3, 2, 'Top 10 mẹo tối ưu hóa pin MacBook giúp kéo dài tuổi thọ gấp đôi',
'top-10-meo-toi-uu-hoa-pin-macbook',
'Khám phá các thiết lập đơn giản trên macOS Sonoma giúp giảm chu kỳ sạc, kiểm soát ứng dụng ngốn pin ngầm và giữ cho pin MacBook luôn ở trạng thái tốt nhất.',
'<h2>Cách bảo vệ và tối ưu hóa pin MacBook</h2>
<p>Pin là linh kiện quan trọng hàng đầu trên laptop. Dưới đây là những mẹo hữu ích đã được kiểm chứng:</p>
<ol>
  <li><strong>Bật tính năng Optimized Battery Charging:</strong> Giúp macOS học thói quen sạc của bạn và tạm dừng sạc trên 80% khi cắm sạc liên tục.</li>
  <li><strong>Kiểm soát ứng dụng chạy ngầm bằng Activity Monitor:</strong> Tắt các ứng dụng chạy tiêu hao CPU không cần thiết.</li>
  <li><strong>Điều chỉnh độ sáng màn hình hợp lý:</strong> Màn hình là thành phần tiêu thụ điện năng nhiều nhất.</li>
  <li><strong>Cập nhật phiên bản macOS mới nhất:</strong> Apple luôn tối ưu driver quản lý năng lượng qua các bản vá.</li>
</ol>',
'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=800', 4, 'published', 98, 8, NOW()),

(3, 2, 1, 'So sánh MacBook Air M2 và MacBook Pro M3: Nên chọn máy nào?',
'so-sanh-macbook-air-m2-va-macbook-pro-m3',
'Phân tích chi tiết sự khác biệt về thiết kế, hiệu năng, màn hình, cổng kết nối và giá bán để giúp bạn chọn chiếc máy tính xách tay phù hợp nhất với nhu cầu.',
'<h2>1. Nhu cầu nào cho MacBook Air M2?</h2>
<p>Nếu bạn cần một chiếc máy cực kỳ mỏng nhẹ, tính di động cao cho các công việc văn phòng, học tập, đồ họa cơ bản thì MacBook Air M2 là lựa chọn kinh tế hàng đầu.</p>
<h2>2. Khi nào nên nâng cấp lên MacBook Pro M3?</h2>
<p>Nếu bạn là developer, designer, dựng video chuyên nghiệp cần quạt tản nhiệt chủ động, màn hình 120Hz ProMotion và nhiều cổng kết nối (HDMI, thẻ nhớ SD) thì MacBook Pro M3 là lựa chọn vượt trội.</p>',
'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=800', 6, 'published', 84, 5, NOW());

INSERT IGNORE INTO post_tags (post_id, tag_id) VALUES
(1, 1), (1, 3),
(2, 4), (2, 5),
(3, 1), (3, 2);

INSERT IGNORE INTO related_posts (post_id, related_post_id, sort_order) VALUES
(1, 3, 1),
(3, 1, 1);

