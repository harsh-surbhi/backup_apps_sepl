-- Migration: Add payment_type column to payment_history table
-- Date: 2024-12-27
-- Description: Add payment_type column with values 'pay' or 'received' to distinguish between payment made and payment received

ALTER TABLE payment_history ADD COLUMN payment_type ENUM('pay', 'received') DEFAULT 'pay' AFTER transaction_id;

-- Update existing records to 'pay' type (default assumption for historical data)
UPDATE payment_history SET payment_type = 'pay' WHERE payment_type IS NULL;

-- Add index on payment_type for better query performance
ALTER TABLE payment_history ADD INDEX idx_payment_type (payment_type);

-- Verify the changes
SELECT * FROM payment_history LIMIT 5;
