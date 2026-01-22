const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading'
});

async function checkSimulations() {
  try {
    await client.connect();
    const result = await client.query(`
      SELECT id, name, status, created_at
      FROM simulations
      ORDER BY created_at DESC
      LIMIT 3
    `);
    console.log('Simulations found:', result.rows);
    await client.end();
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

checkSimulations();
