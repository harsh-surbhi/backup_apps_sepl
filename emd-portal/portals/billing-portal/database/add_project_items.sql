-- Project Items Table for Cloud Projects
USE billingportal;

-- Create project_items table
CREATE TABLE IF NOT EXISTS project_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sales_header_id INT NOT NULL,
  project_id INT NOT NULL,
  product VARCHAR(255) NOT NULL,
  type VARCHAR(100),
  distributor VARCHAR(255),
  quoted_price DECIMAL(15, 2),
  unit_measure VARCHAR(50),
  quantity INT DEFAULT 1,
  model VARCHAR(255),
  deployed_on DATE,
  status VARCHAR(100),
  deactivation_date DATE,
  discovery_status VARCHAR(100),
  purchase_header VARCHAR(255),
  description TEXT,
  resource_id VARCHAR(255),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (sales_header_id) REFERENCES sales_headers(id) ON DELETE CASCADE,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  INDEX idx_sales_header_id (sales_header_id),
  INDEX idx_project_id (project_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
