-- Billing Portal Database Schema

CREATE DATABASE IF NOT EXISTS billingportal;
USE billingportal;

-- Projects Table
CREATE TABLE IF NOT EXISTS projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_name VARCHAR(255) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  tenure_years INT DEFAULT 0,
  tenure_months INT DEFAULT 0,
  project_type VARCHAR(100) NOT NULL DEFAULT 'Licenses Only',
  billing_partner_id INT NULL,
  owner_name VARCHAR(255),
  owner_email VARCHAR(255),
  monthly_purchasing_value DECIMAL(15, 2) DEFAULT 0.00,
  monthly_sales_value DECIMAL(15, 2) DEFAULT 0.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_project_name (project_name),
  INDEX idx_start_date (start_date),
  INDEX idx_owner_email (owner_email),
  INDEX idx_billing_partner_id (billing_partner_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- OEMs Table
CREATE TABLE IF NOT EXISTS oems (
  id INT AUTO_INCREMENT PRIMARY KEY,
  oem_name VARCHAR(255) NOT NULL UNIQUE,
  partnership_status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_oem_name (oem_name),
  INDEX idx_partnership_status (partnership_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Billing Partners Table
CREATE TABLE IF NOT EXISTS billing_partners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_partner_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Cloud Discounts Table
CREATE TABLE IF NOT EXISTS cloud_discounts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  discount_type ENUM('PAYG','RI') NOT NULL,
  financial_year VARCHAR(9) NOT NULL, -- e.g., 2025-26
  discount_percent DECIMAL(5,2) NOT NULL,
  lsp_partner_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_project_type_fy (project_id, discount_type, financial_year),
  INDEX idx_project_id (project_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Products Table
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  oem_id INT NOT NULL,
  product_category ENUM('Cloud', 'Security', 'License') NOT NULL,
  product_type VARCHAR(255) NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_oem FOREIGN KEY (oem_id) REFERENCES oems(id) ON DELETE CASCADE,
  INDEX idx_oem_id (oem_id),
  INDEX idx_product_category (product_category),
  INDEX idx_product_name (product_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Purchase Headers Table
CREATE TABLE IF NOT EXISTS purchase_headers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  header_name VARCHAR(255) NOT NULL UNIQUE,
  project_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_purchase_headers_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
  INDEX idx_header_name (header_name),
  INDEX idx_project_id (project_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sales Headers Table
CREATE TABLE IF NOT EXISTS sales_headers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  header_name VARCHAR(255) NOT NULL,
  quantity INT NOT NULL,
  description TEXT,
  display_order INT NOT NULL DEFAULT 0,
  is_expanded BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sales_headers_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  INDEX idx_project_id (project_id),
  INDEX idx_header_name (header_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Project Items Table
CREATE TABLE IF NOT EXISTS project_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  sales_header_id INT NOT NULL,
  product VARCHAR(255) NOT NULL,
  type VARCHAR(255),
  distributor VARCHAR(255),
  quoted_price VARCHAR(50),
  unit_measure VARCHAR(50),
  quantity INT,
  model VARCHAR(255),
  deployed_on DATE,
  status VARCHAR(50),
  deactivation_date DATE,
  discovery_status VARCHAR(50),
  purchase_header VARCHAR(255),
  purchase_header_id INT,
  description TEXT,
  resource_id VARCHAR(255),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_project_items_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_project_items_sales_header FOREIGN KEY (sales_header_id) REFERENCES sales_headers(id) ON DELETE CASCADE,
  CONSTRAINT fk_project_items_purchase_header FOREIGN KEY (purchase_header_id) REFERENCES purchase_headers(id) ON DELETE SET NULL,
  INDEX idx_project_id (project_id),
  INDEX idx_sales_header_id (sales_header_id),
  INDEX idx_purchase_header_id (purchase_header_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Billing Entries Table
CREATE TABLE IF NOT EXISTS billing_entries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  billing_year INT NOT NULL,
  billing_month INT NOT NULL,
  portal_billing DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  sales_billing DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  purchase_billing DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_billing_entries_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_project_year_month (project_id, billing_year, billing_month),
  INDEX idx_project_id (project_id),
  INDEX idx_year_month (billing_year, billing_month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS billing_entry_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  billing_entry_id INT NOT NULL,
  project_item_id INT NOT NULL,
  billing_type ENUM('portal','sales','purchase') NOT NULL,
  price_entered DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_billing_entry_items_entry FOREIGN KEY (billing_entry_id) REFERENCES billing_entries(id) ON DELETE CASCADE,
  CONSTRAINT fk_billing_items_item FOREIGN KEY (project_item_id) REFERENCES project_items(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_entry_item_type (billing_entry_id, project_item_id, billing_type),
  INDEX idx_entry_type (billing_entry_id, billing_type),
  INDEX idx_project_item (project_item_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_invoices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  billing_year INT NOT NULL,
  billing_month INT NOT NULL,
  invoice_reference_number VARCHAR(255) NOT NULL,
  invoice_total_amount_excl_gst DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  invoice_type ENUM('PAYG','RI') NOT NULL,
  invoice_date DATE NOT NULL,
  description TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_project_invoices_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  INDEX idx_project_invoice_month (project_id, billing_year, billing_month),
  INDEX idx_project_invoice_type (project_id, invoice_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sample data for testing
INSERT INTO projects (project_name, start_date, end_date, tenure_years, tenure_months, project_type, owner_name, owner_email, monthly_purchasing_value, monthly_sales_value) VALUES
('Microsoft Azure Services', '2026-01-01', '2028-12-31', 3, 0, 'Licenses Only', 'John Doe', 'john.doe@example.com', 150000.00, 180000.00),
('Office 365 Enterprise', '2025-06-01', '2027-05-31', 2, 0, 'Licenses Only', 'Jane Smith', 'jane.smith@example.com', 75000.00, 95000.00);

INSERT INTO oems (oem_name, partnership_status) VALUES
('Microsoft Corporation', 'Active'),
('Adobe Inc.', 'Active'),
('Autodesk', 'Inactive'),
('Oracle Corporation', 'Active');
