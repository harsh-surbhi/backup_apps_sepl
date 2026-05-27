-- Migration: Add risk_coverage column to insurance_policies table
-- Description: Add a new field to store risk coverage information for each policy

ALTER TABLE insurance_policies ADD COLUMN risk_coverage VARCHAR(100) AFTER premium_amount;

-- Add index for future queries
ALTER TABLE insurance_policies ADD INDEX idx_risk_coverage (risk_coverage);
