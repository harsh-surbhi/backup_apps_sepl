const mysql = require('mysql2/promise');

async function addCaseOwnersColumn() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || 'root',
      database: process.env.DB_NAME || 'easyreminder'
    });

    console.log('Connected to database');

    // Check if column exists
    const [columns] = await connection.query(
      "SHOW COLUMNS FROM sepl_opportunities LIKE 'case_owners'"
    );

    if (columns.length === 0) {
      console.log('Adding case_owners column...');
      await connection.query(
        'ALTER TABLE sepl_opportunities ADD COLUMN case_owners JSON AFTER case_owner_name'
      );
      console.log('✓ case_owners column added successfully');
    } else {
      console.log('✓ case_owners column already exists');
    }

    await connection.end();
  } catch (error) {
    console.error('Error:', error);
    if (connection) await connection.end();
    process.exit(1);
  }
}

addCaseOwnersColumn();
