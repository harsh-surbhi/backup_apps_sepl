const mysql = require('mysql2');
const dotenv = require('dotenv');

dotenv.config({ path: './backend/.env' });

const connection = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

connection.connect((err) => {
  if (err) {
    console.error('Connection error:', err);
    process.exit(1);
  }
  console.log('Connected to database');

  // Drop the foreign key constraint
  connection.query('ALTER TABLE payment_history DROP FOREIGN KEY IF EXISTS payment_history_ibfk_1', (err) => {
    if (err) {
      console.error('Error dropping foreign key:', err);
    } else {
      console.log('Foreign key constraint dropped successfully');
    }
    connection.end();
  });
});
