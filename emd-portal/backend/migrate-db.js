// Direct database migration script using the initialized pool
const database = require('./dist/config/database');

(async () => {
  try {
    console.log('Initializing database connection...');
    await database.initializeDatabase();
    
    console.log('Starting status migration...');
    
    const queries = [
      ['UPDATE emd SET status = ? WHERE status = ?', ['Live EMD / ePBG', 'In Process']],
      ['UPDATE emd SET status = ? WHERE status = ?', ['To Be Released (Expiry)', 'To Be Released']],
      ['UPDATE epbg SET status = ? WHERE status = ?', ['Live EMD / ePBG', 'In Process']],
      ['UPDATE epbg SET status = ? WHERE status = ?', ['To Be Released (Expiry)', 'To Be Released']],
    ];
    
    for (const [query, params] of queries) {
      try {
        const result = await database.executeQuery(query, params);
        console.log(`✓ Executed: ${query.substring(0, 50)}... (Params: ${params.join(', ')})`);
      } catch (err) {
        console.log(`  Note: ${err.message}`);
      }
    }
    
    // Verify the updates
    console.log('\nVerifying updates...');
    const emdStatuses = await database.executeQuery('SELECT DISTINCT status FROM emd', []);
    const epbgStatuses = await database.executeQuery('SELECT DISTINCT status FROM epbg', []);
    
    console.log('EMD statuses:', emdStatuses.map(r => r.status));
    console.log('ePBG statuses:', epbgStatuses.map(r => r.status));
    
    console.log('\n✓ Migration completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Migration error:', err.message);
    process.exit(1);
  }
})();
