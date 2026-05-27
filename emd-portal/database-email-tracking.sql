-- Email Delivery Tracking Table
-- Tracks all email sends for debugging and monitoring

CREATE TABLE IF NOT EXISTS email_delivery_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  task_id INT NOT NULL,
  recipient_email VARCHAR(255) NOT NULL,
  email_type ENUM('task_created', 'task_assigned', 'task_updated') NOT NULL,
  status ENUM('pending', 'sent', 'failed') DEFAULT 'pending',
  message_id VARCHAR(255),
  error_message LONGTEXT,
  retry_count INT DEFAULT 0,
  max_retries INT DEFAULT 3,
  sent_by_user_id INT,
  sent_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_task_id (task_id),
  INDEX idx_recipient_email (recipient_email),
  INDEX idx_status (status),
  INDEX idx_created_at (created_at),
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Optional: View for quick status checks
CREATE OR REPLACE VIEW email_delivery_summary AS
SELECT 
  task_id,
  email_type,
  COUNT(*) as total_emails,
  SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent_count,
  SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_count,
  SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
  MAX(updated_at) as last_update
FROM email_delivery_log
GROUP BY task_id, email_type;
