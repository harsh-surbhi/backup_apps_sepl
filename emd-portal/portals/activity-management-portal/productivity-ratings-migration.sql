-- Migration to add productivity ratings table
USE tasktracker;

-- Create productivity_ratings table
CREATE TABLE IF NOT EXISTS productivity_ratings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  rated_by_id INT NOT NULL,
  rating_date DATE NOT NULL,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 10),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_user_date (user_id, rating_date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (rated_by_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_date (user_id, rating_date),
  INDEX idx_rated_by (rated_by_id)
);
