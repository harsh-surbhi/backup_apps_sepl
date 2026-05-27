const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'easyreminder',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

(async () => {
  const conn = await pool.getConnection();
  try {
    console.log('Starting status migration...');
    
    const [emdResult1] = await conn.execute(
      'UPDATE emd SET status = ? WHERE status = ?', 
      ['Live EMD / ePBG', 'In Process']
    );
    console.log(`EMD: Updated ${emdResult1.affectedRows} records from "In Process" to "Live EMD / ePBG"`);
    
    const [emdResult2] = await conn.execute(
      'UPDATE emd SET status = ? WHERE status = ?', 
      ['To Be Released (Expiry)', 'To Be Released']
    );
    console.log(`EMD: Updated ${emdResult2.affectedRows} records from "To Be Released" to "To Be Released (Expiry)"`);
    
    const [epbgResult1] = await conn.execute(
      'UPDATE epbg SET status = ? WHERE status = ?', 
      ['Live EMD / ePBG', 'In Process']
    );
    console.log(`ePBG: Updated ${epbgResult1.affectedRows} records from "In Process" to "Live EMD / ePBG"`);
    
    const [epbgResult2] = await conn.execute(
      'UPDATE epbg SET status = ? WHERE status = ?', 
      ['To Be Released (Expiry)', 'To Be Released']
    );
    console.log(`ePBG: Updated ${epbgResult2.affectedRows} records from "To Be Released" to "To Be Released (Expiry)"`);
    
    console.log('Migration completed successfully!');
  } catch (err) {
    console.error('Migration error:', err.message);
    process.exit(1);
  } finally {
    await conn.release();
    await pool.end();
    process.exit(0);
  }
})();
