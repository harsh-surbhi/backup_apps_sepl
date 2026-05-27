const mysql = require('mysql2');
require('dotenv').config();

// Validate required environment variables early for clearer errors
const requiredEnv = ['DB_HOST', 'DB_USER', 'DB_NAME'];
const missing = requiredEnv.filter(
  (k) => !process.env[k] || String(process.env[k]).trim() === ''
);

if (missing.length > 0) {
  console.error(
    `Error: Missing required database env vars: ${missing.join(', ')}.\n` +
      'Create backend/.env (see backend/.env.example) and set DB_HOST, DB_USER, DB_NAME, and DB_PASSWORD if needed.'
  );
  // Exit to avoid confusing mysql errors
  process.exit(1);
}

// Create a connection pool for better performance
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT) || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Get promise-based connection
const promisePool = pool.promise();

// Test database connection
pool.getConnection((err, connection) => {
  if (err) {
    console.error('Error connecting to database:', err.message);
    return;
  }
  console.log('✅ Database connected successfully');
  connection.release();
});

module.exports = promisePool;
