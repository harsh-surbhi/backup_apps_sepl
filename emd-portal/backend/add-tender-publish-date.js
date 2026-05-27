const mysql = require('mysql2/promise');

async function runMigration() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'root',
    database: 'easyreminder'
  });

  try {
    console.log('Adding tender_publish_date column to sepl_opportunities...');
    
    // Check if column exists
    const [rows] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'sepl_opportunities' 
      AND COLUMN_NAME = 'tender_publish_date' 
      AND TABLE_SCHEMA = 'easyreminder'
    `);

    if (rows.length > 0) {
      console.log('Column tender_publish_date already exists. Skipping...');
      return;
    }

    // Add column after tender_name
    await connection.execute(`
      ALTER TABLE sepl_opportunities 
      ADD COLUMN tender_publish_date DATE 
      AFTER tender_name
    `);

    console.log('✓ Successfully added tender_publish_date column');
  } catch (error) {
    console.error('Error during migration:', error);
    throw error;
  } finally {
    await connection.end();
  }
}

runMigration().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
