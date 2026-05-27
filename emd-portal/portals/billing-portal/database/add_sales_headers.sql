-- Sales Headers Table for Cloud Projects
USE billingportal;

CREATE TABLE IF NOT EXISTS sales_headers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  header_name VARCHAR(255) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  description TEXT,
  display_order INT DEFAULT 0,
  is_expanded BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  INDEX idx_project_id (project_id),
  INDEX idx_display_order (display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
