-- Migration: Thêm cột link động và icon (hỗ trợ key có sẵn, URL/SVG upload, mã Iconify hoặc Emoji)
ALTER TABLE categories
ADD COLUMN link VARCHAR(500) NULL AFTER description,
ADD COLUMN icon VARCHAR(500) NULL AFTER link;
