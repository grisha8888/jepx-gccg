const { db, demand } = require('./lib/db');

(async () => {
  try {
    const result = await db.select().from(demand);
    console.log('Demand records count:', result.length);
    if (result.length > 0) {
      console.log('Sample record:', JSON.stringify(result[0], null, 2));
    }
  } catch (e) {
    console.error('Error:', e.message);
  }
  process.exit(0);
})();
