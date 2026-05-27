const { executeQuery } = require('./dist/config/database');

(async () => {
  try {
    await require('./dist/config/database').initializeDatabase();
    
    const emdResult = await executeQuery('SELECT DISTINCT status FROM emd', []);
    const epbgResult = await executeQuery('SELECT DISTINCT status FROM epbg', []);
    
    console.log('EMD statuses:', emdResult.map(r => r.status));
    console.log('ePBG statuses:', epbgResult.map(r => r.status));
    
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
})();
