-- PasarCatat (versi lokal) — skema MySQL / MariaDB
-- Uang disimpan sebagai BIGINT (Rupiah, tanpa desimal).

CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name     VARCHAR(191) NULL,
  shop_name     VARCHAR(191) NULL,
  role          VARCHAR(16) NOT NULL DEFAULT 'user',
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  token_version INT UNSIGNED NOT NULL DEFAULT 0,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Catatan percobaan login gagal & pendaftaran (pembatas brute force)
CREATE TABLE IF NOT EXISTS auth_attempts (
  id         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  kind       VARCHAR(16) NOT NULL,
  ip         VARCHAR(45) NOT NULL,
  email      VARCHAR(191) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_attempts_email (kind, email, created_at),
  INDEX idx_attempts_ip (kind, ip, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS products (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  name       VARCHAR(191) NOT NULL,
  price      BIGINT NOT NULL DEFAULT 0,
  cost       BIGINT NOT NULL DEFAULT 0,
  stock      INT NOT NULL DEFAULT 0,
  unit       VARCHAR(32) NOT NULL DEFAULT 'pcs',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_products_user (user_id, created_at),
  CONSTRAINT fk_products_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sales (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       INT UNSIGNED NOT NULL,
  total         BIGINT NOT NULL DEFAULT 0,
  cost_total    BIGINT NOT NULL DEFAULT 0,
  profit        BIGINT NOT NULL DEFAULT 0,
  paid          BIGINT NOT NULL DEFAULT 0,
  change_amount BIGINT NOT NULL DEFAULT 0,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sales_user_date (user_id, created_at),
  CONSTRAINT fk_sales_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Snapshot barang saat transaksi (tetap utuh walau produk diubah/dihapus)
CREATE TABLE IF NOT EXISTS sale_items (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sale_id    INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NULL,
  name       VARCHAR(191) NOT NULL,
  price      BIGINT NOT NULL,
  cost       BIGINT NOT NULL DEFAULT 0,
  qty        INT NOT NULL,
  subtotal   BIGINT NOT NULL,
  profit     BIGINT NOT NULL,
  INDEX idx_items_sale (sale_id),
  CONSTRAINT fk_items_sale FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
