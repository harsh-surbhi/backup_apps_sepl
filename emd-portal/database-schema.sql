-- Create database
CREATE DATABASE IF NOT EXISTS easyreminder;
USE easyreminder;

-- Users table
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  azure_oid VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  last_login TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_azure_oid (azure_oid)
);

-- Products table
CREATE TABLE products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  vendor VARCHAR(255),
  purchase_date DATE,
  expiry_date DATE NOT NULL,
  price DECIMAL(10, 2),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_expiry_date (expiry_date)
);

-- Notification emails table
CREATE TABLE notification_emails (
  id INT PRIMARY KEY AUTO_INCREMENT,
  product_id INT NOT NULL,
  email VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  INDEX idx_product_id (product_id),
  UNIQUE KEY unique_product_email (product_id, email)
);

-- Notifications log table
CREATE TABLE notifications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  status ENUM('pending', 'sent', 'failed') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_product_id (product_id),
  INDEX idx_created_at (created_at)
);

-- Email configuration table
CREATE TABLE email_config (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT UNIQUE NOT NULL,
  notification_enabled BOOLEAN DEFAULT TRUE,
  reminder_days INT DEFAULT 30,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
-- User Permissions table for admin access control
CREATE TABLE user_permissions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT UNIQUE NOT NULL,
  can_create_products BOOLEAN DEFAULT FALSE,
  can_view_products BOOLEAN DEFAULT FALSE,
  can_delete_products BOOLEAN DEFAULT FALSE,
  can_create_tasks BOOLEAN DEFAULT FALSE,
  can_view_tasks BOOLEAN DEFAULT FALSE,
  can_delete_tasks BOOLEAN DEFAULT FALSE,
  can_create_emd BOOLEAN DEFAULT FALSE,
  can_view_emd BOOLEAN DEFAULT FALSE,
  can_delete_emd BOOLEAN DEFAULT FALSE,
  can_create_insurance BOOLEAN DEFAULT FALSE,
  can_view_insurance BOOLEAN DEFAULT FALSE,
  can_delete_insurance BOOLEAN DEFAULT FALSE,
  can_view_hr_recruitment BOOLEAN DEFAULT FALSE,
  can_create_hr_recruitment BOOLEAN DEFAULT FALSE,
  can_delete_hr_recruitment BOOLEAN DEFAULT FALSE,
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id)
);