-- ============================================================
-- Inventory Analytics System — Database Schema
-- ============================================================
-- Run this file against your MySQL database to create all
-- required tables and modifications.
-- ============================================================

-- 1. Stock History Table (for add-stock / remove-stock logging)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS stock_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  quantity_change INT NOT NULL COMMENT 'Always positive; change_type indicates direction',
  previous_stock INT NOT NULL,
  new_stock INT NOT NULL,
  change_type ENUM('add', 'remove', 'sale') NOT NULL,
  reason VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Add low_stock_threshold column to products table
-- ------------------------------------------------------------
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS low_stock_threshold INT DEFAULT 10
  COMMENT 'Per-product threshold for low stock alerts, defaults to 10';

-- 3. Sales table (if not already created)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sales (
  sale_id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  quantity_sold INT NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  purchase_price DECIMAL(10, 2) DEFAULT 0.00 COMMENT 'Denormalized cost price at time of sale for profit calc',
  profit DECIMAL(10, 2) DEFAULT 0.00 COMMENT '(unit_price - purchase_price) * quantity_sold',
  sale_date DATE DEFAULT NULL,
  customer_name VARCHAR(255) DEFAULT NULL,
  customer_phone VARCHAR(50) DEFAULT NULL,
  customer_email VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Add purchase_price column to products table
-- ------------------------------------------------------------
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS purchase_price DECIMAL(10, 2) DEFAULT 0.00
  COMMENT 'Cost price of the product for profit margin calculations';
