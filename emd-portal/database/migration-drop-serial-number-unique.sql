-- Drop serial_number unique index/column if present to remove duplicate errors
SET @schema_name = (SELECT DATABASE());

-- Drop unique index named serial_number if it exists
SET @idx_exists = (
  SELECT COUNT(*)
  FROM information_schema.statistics
  WHERE table_schema = @schema_name
    AND table_name = 'sepl_opportunities'
    AND index_name = 'serial_number'
);
SET @drop_idx_sql = IF(
  @idx_exists > 0,
  'ALTER TABLE sepl_opportunities DROP INDEX serial_number',
  'SELECT "Index serial_number not present"'
);
PREPARE drop_idx_stmt FROM @drop_idx_sql;
EXECUTE drop_idx_stmt;
DEALLOCATE PREPARE drop_idx_stmt;

-- Drop column serial_number if it exists (not used by the app)
SET @col_exists = (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = @schema_name
    AND table_name = 'sepl_opportunities'
    AND column_name = 'serial_number'
);
SET @drop_col_sql = IF(
  @col_exists > 0,
  'ALTER TABLE sepl_opportunities DROP COLUMN serial_number',
  'SELECT "Column serial_number not present"'
);
PREPARE drop_col_stmt FROM @drop_col_sql;
EXECUTE drop_col_stmt;
DEALLOCATE PREPARE drop_col_stmt;
