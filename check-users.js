const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading'
});

client.connect().then(() => {
  return client.query('SELECT id, email, name FROM "user" LIMIT 5');
}).then(result => {
  console.log('Users:', JSON.stringify(result.rows, null, 2));
  client.end();
}).catch(err => {
  console.error('Error:', err.message);
  client.end();
});
