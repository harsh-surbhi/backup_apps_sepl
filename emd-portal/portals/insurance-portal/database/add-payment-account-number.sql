-- Migration: Add account_number column to payment_history for received/account mode
-- Date: 2026-02-28

ALTER TABLE payment_history
  ADD COLUMN account_number VARCHAR(100) NULL AFTER transaction_id;

-- Optional index for quick filtering/searching by account number
ALTER TABLE payment_history
  ADD INDEX idx_account_number (account_number);
