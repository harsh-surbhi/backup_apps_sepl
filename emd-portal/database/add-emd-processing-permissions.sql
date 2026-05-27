-- EMD Processing and Approval Permission Migration
-- Adds can_process_emd and can_approve_emd columns to user_permissions table
-- Run Date: 2026-02-24

-- Add can_process_emd column
SET @dbname = DATABASE();
SET @tablename = "user_permissions";
SET @columnname = "can_process_emd";
SET @preparedStatement = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = @dbname AND TABLE_NAME = @tablename AND COLUMN_NAME = @columnname) > 0,
  "SELECT 1",
  "ALTER TABLE user_permissions ADD COLUMN can_process_emd BOOLEAN DEFAULT FALSE AFTER can_delete_emd"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- Add can_approve_emd column
SET @columnname = "can_approve_emd";
SET @preparedStatement = (SELECT IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = @dbname AND TABLE_NAME = @tablename AND COLUMN_NAME = @columnname) > 0,
  "SELECT 1",
  "ALTER TABLE user_permissions ADD COLUMN can_approve_emd BOOLEAN DEFAULT FALSE AFTER can_process_emd"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;

-- Grant processing and approval permissions to admin users (harsh and vikas)
UPDATE user_permissions 
SET can_process_emd = TRUE, can_approve_emd = TRUE
WHERE user_id IN (
  SELECT id FROM users WHERE email IN ('harsh@surbhi.net', 'vikas@surbhi.net')
);

-- Verify the migration
SELECT 
  u.email,
  up.can_view_emd,
  up.can_create_emd,
  up.can_delete_emd,
  up.can_process_emd,
  up.can_approve_emd,
  up.is_admin
FROM users u
JOIN user_permissions up ON u.id = up.user_id
WHERE up.is_active = TRUE
ORDER BY u.email;
