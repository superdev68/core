-- Ví: mỗi user đúng 1 dòng, tạo sẵn lúc đăng ký
CREATE TABLE IF NOT EXISTS wallets (
    id             BIGINT   NOT NULL AUTO_INCREMENT,
    created_date   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    modified_date  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_date   DATETIME NULL,
    user_id        BIGINT   NOT NULL,
    balance        BIGINT   NOT NULL DEFAULT 0,      -- số dư khả dụng (VND)
    PRIMARY KEY (id),
    UNIQUE KEY uq_wallets_user_id (user_id),
    CONSTRAINT chk_wallets_balance CHECK (balance >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Lệnh nạp tiền: 1 dòng = 1 payment link payOS (giống bảng orders hiện có:
-- order_code, payment_link_id, checkout_url)
CREATE TABLE IF NOT EXISTS wallet_topups (
    id                   BIGINT       NOT NULL AUTO_INCREMENT,
    created_date         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    modified_date        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_date         DATETIME     NULL,
    user_id              BIGINT       NOT NULL,
    code                 VARCHAR(20)  NOT NULL,       -- mã riêng hiển thị cho user, vd NAPJK2F9S
    order_code           BIGINT       NOT NULL,       -- orderCode số gửi payOS
    payment_link_id      VARCHAR(64)  NULL,           -- paymentLinkId payOS trả về
    checkout_url         VARCHAR(500) NULL,           -- link/QR thanh toán
    amount_vnd           BIGINT       NOT NULL,       -- số tiền yêu cầu nạp
    received_amount_vnd  BIGINT       NULL,           -- số tiền thực nhận (cột "Đã nhận"), NULL khi chưa trả
    status               ENUM('pending','paid','cancelled','expired') NOT NULL DEFAULT 'pending',
    payos_reference      VARCHAR(64)  NULL,           -- mã tham chiếu giao dịch ngân hàng từ webhook
    paid_date            DATETIME     NULL,
    expired_date         DATETIME     NULL,           -- hạn của payment link
    -- Hóa đơn VAT: snapshot lúc tạo lệnh (hóa đơn tự phát hành, không sửa được sau đó)
    invoice_info         JSON         NULL,           -- {buyer_name, tax_code, address, email} hoặc NULL = khách lẻ
    invoice_status       ENUM('none','pending','issued','failed') NOT NULL DEFAULT 'none',
    invoice_number       VARCHAR(50)  NULL,
    invoice_url          VARCHAR(500) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_wallet_topups_code (code),
    UNIQUE KEY uq_wallet_topups_order_code (order_code),
    UNIQUE KEY uq_wallet_topups_link (payment_link_id),
    KEY idx_wallet_topups_user (user_id, created_date),        -- "Lịch sử lệnh nạp"
    KEY idx_wallet_topups_status (status, created_date)        -- job đối soát/hết hạn đơn pending
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sổ cái = bảng "Biến động số dư". Chỉ INSERT, không UPDATE/DELETE
CREATE TABLE IF NOT EXISTS wallet_transactions (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    created_date   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    user_id        BIGINT       NOT NULL,
    type           ENUM('topup','purchase','refund','withdraw','withdraw_refund','adjust') NOT NULL,
    amount         BIGINT       NOT NULL,             -- có dấu: cộng dương, trừ âm
    balance_after  BIGINT       NOT NULL,             -- số dư ví sau giao dịch
    ref_type       VARCHAR(30)  NULL,                 -- 'topup' | 'withdrawal' | 'order' ...
    ref_id         BIGINT       NULL,                 -- id bản ghi nguồn
    ref_code       VARCHAR(30)  NULL,                 -- cột "Chứng từ": NAPJK2F9S, RUTK8M2QX, mã đơn...
    description    VARCHAR(255) NULL,                 -- cột "Nội dung"
    PRIMARY KEY (id),
    -- chốt chống ghi trùng: 1 lệnh nạp chỉ cộng 1 lần, 1 lệnh rút chỉ trừ/hoàn 1 lần
    -- (ref_id NULL, ví dụ adjust thủ công, thì MySQL cho phép trùng)
    UNIQUE KEY uq_wallet_transactions_ref (ref_type, ref_id, type),
    KEY idx_wallet_transactions_user (user_id, id)    -- lịch sử, mới nhất trước
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Log webhook thô từ payOS (payment, và payout khi mở rộng tự động) để đối soát/debug
CREATE TABLE IF NOT EXISTS payos_webhook_logs (
    id               BIGINT       NOT NULL AUTO_INCREMENT,
    created_date     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    modified_date    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    event_type       ENUM('payment','payout') NOT NULL DEFAULT 'payment',
    order_code       BIGINT       NULL,
    payout_id        VARCHAR(64)  NULL,
    signature_valid  TINYINT(1)   NOT NULL DEFAULT 0,
    processed        TINYINT(1)   NOT NULL DEFAULT 0,
    error_message    VARCHAR(500) NULL,
    raw_body         MEDIUMTEXT   NOT NULL,           -- nguyên văn body nhận được
    PRIMARY KEY (id),
    KEY idx_payos_webhook_order (order_code),
    KEY idx_payos_webhook_payout (payout_id),
    KEY idx_payos_webhook_pending (processed, created_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tạo ví sẵn cho các user đã tồn tại trước khi áp dụng migration
INSERT INTO wallets (user_id)
SELECT id FROM users WHERE deleted_date IS NULL
ON DUPLICATE KEY UPDATE user_id = wallets.user_id;
