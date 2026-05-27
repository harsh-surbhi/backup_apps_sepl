const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function runMigration() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || 'root',
      multipleStatements: true
    });

    const migrationSql = fs.readFileSync(
      path.join(__dirname, '..', 'database', 'migration-add-sepl-entry-number.sql'),
      'utf8'
    );

    console.log('Running migration...');
    await connection.query(migrationSql);
    console.log('✓ Migration completed successfully');

    await connection.end();
    process.exit(0);
  } catch (err) {
    console.error('✗ Migration failed:', err.message);
    process.exit(1);
  }
}

runMigration();
