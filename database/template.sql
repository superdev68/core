USE ecommerce_v2;

CREATE TABLE IF NOT EXISTS creators (
    id            BIGINT        NOT NULL AUTO_INCREMENT,
    created_date  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    modified_date DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_date  DATETIME      NULL,
    name          VARCHAR(150)  NOT NULL,
    slug          VARCHAR(150)  NOT NULL,
    avatar_url    VARCHAR(500)  NULL,
    profile_url   VARCHAR(500)  NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_creators_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS template_tags (
    id            BIGINT        NOT NULL AUTO_INCREMENT,
    created_date  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    modified_date DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_date  DATETIME      NULL,
    name          VARCHAR(100)  NOT NULL,
    slug          VARCHAR(100)  NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_tags_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS templates (
    id             BIGINT         NOT NULL AUTO_INCREMENT,
    created_date   DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    modified_date  DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_date   DATETIME       NULL,
    creator_id     BIGINT         NOT NULL,
    category_id    VARCHAR(255)   NOT NULL,
    title          VARCHAR(200)   NOT NULL,
    slug           VARCHAR(200)   NOT NULL,
    summary        VARCHAR(500)   NULL,
    description    TEXT           NULL,
    cover_url      VARCHAR(500)   NOT NULL,
    preview_url    VARCHAR(500)   NULL,
    source_url     VARCHAR(500)   NOT NULL,
    price          DECIMAL(12,2)  NOT NULL DEFAULT 0,
    currency       CHAR(3)        NOT NULL DEFAULT 'USD',
    status         ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
    is_featured    TINYINT(1)     NOT NULL DEFAULT 0,
    view_count     INT UNSIGNED   NOT NULL DEFAULT 0,
    like_count     INT UNSIGNED   NOT NULL DEFAULT 0,
    use_count      INT UNSIGNED   NOT NULL DEFAULT 0,
    published_date DATETIME       NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_templates_slug (slug),
    KEY idx_templates_list (status, category_id, published_date),
    KEY idx_templates_popular (status, like_count),
    KEY idx_templates_creator (creator_id),
    FULLTEXT KEY ft_templates_search (title, summary),
    CONSTRAINT fk_templates_creator  FOREIGN KEY (creator_id)  REFERENCES creators (id),
    CONSTRAINT fk_templates_category FOREIGN KEY (category_id) REFERENCES categories (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS template_images (
    id            BIGINT        NOT NULL AUTO_INCREMENT,
    created_date  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    modified_date DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_date  DATETIME      NULL,
    template_id   BIGINT        NOT NULL,
    url           VARCHAR(500)  NOT NULL,
    alt           VARCHAR(200)  NULL,
    sort_order    INT           NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    KEY idx_template_images_template (template_id, sort_order),
    CONSTRAINT fk_template_images_template FOREIGN KEY (template_id) REFERENCES templates (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS template_tag_mappings (
    template_id   BIGINT        NOT NULL,
    tag_id        BIGINT        NOT NULL,
    created_date  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (template_id, tag_id),
    KEY idx_template_tag_mappings_tag (tag_id),
    CONSTRAINT fk_template_tag_mappings_template FOREIGN KEY (template_id) REFERENCES templates (id) ON DELETE CASCADE,
    CONSTRAINT fk_template_tag_mappings_tag      FOREIGN KEY (tag_id)      REFERENCES template_tags (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


