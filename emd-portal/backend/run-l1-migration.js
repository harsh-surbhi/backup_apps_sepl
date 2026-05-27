const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function runMigration() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || 'root',
      database: process.env.DB_NAME || 'easyreminder',
      multipleStatements: true
    });

    const migrationSql = fs.readFileSync(
      path.join(__dirname, '..', 'database', 'migration-add-l1-fields.sql'),
      'utf8'
    );

    console.log('Running L1 Bid Details migration...');
    await connection.query(migrationSql);
    console.log('✓ L1 Bid Details migration completed successfully');
    console.log('✓ Added columns: l1_cost, l1_company_name, quotation_amount, gst_inclusive, pricing_model, ra, submission_date');

    await connection.end();
    process.exit(0);
  } catch (err) {
    console.error('✗ Migration failed:', err.message);
    process.exit(1);
  }
}

runMigration();
