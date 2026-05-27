-- Cleanup script: enforce Life Insurance–only data
-- Run in MySQL: mysql -u root -p family_insurance_db < database/cleanup_life_only.sql

SET FOREIGN_KEY_CHECKS = 0;

-- 1) Remove payments tied to motor policies
DELETE FROM payment_history WHERE policy_source = 'motor';

-- 2) Purge all motor insurance policies
DELETE FROM motor_insurance_policies;

-- 3) Purge non-Life regular policies
DELETE FROM insurance_policies WHERE TRIM(policy_type) <> 'Life Insurance';

-- 4) Delete subcategories for non-Life categories
DELETE ps FROM policy_subcategories ps
JOIN policy_categories pc ON ps.category_id = pc.id
WHERE TRIM(pc.name) <> 'Life Insurance';

-- 5) Delete non-Life categories
DELETE FROM policy_categories WHERE TRIM(name) <> 'Life Insurance';

SET FOREIGN_KEY_CHECKS = 1;

-- Optional: compact tables
OPTIMIZE TABLE payment_history;
OPTIMIZE TABLE insurance_policies;
OPTIMIZE TABLE policy_subcategories;
OPTIMIZE TABLE policy_categories;
