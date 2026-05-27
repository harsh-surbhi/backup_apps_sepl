-- Migration to add notifications table for TaskTracker
USE tasktracker;

CREATE TABLE IF NOT EXISTS notifications (
  id INT PRIMARY KEY AUTO_INCREMENT,
  recipient_user_id INT NOT NULL,
  actor_user_id INT DEFAULT NULL,
  portal VARCHAR(100) DEFAULT 'tasktracker',
  entity_type VARCHAR(50),
  entity_id INT,
  message TEXT,
  link VARCHAR(500),
  read_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (recipient_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_recipient (recipient_user_id),
  INDEX idx_actor (actor_user_id),
  INDEX idx_entity (entity_type, entity_id),
  INDEX idx_read_at (read_at),
  INDEX idx_created_at (created_at)
);
