const { createClient } = require('@libsql/client');
const client = createClient({ url: 'file:features.db' });

// Get dev user's assets
const result = client.execute('SELECT id, name, capacity, "maxDischargeRate", "chargeEfficiency", "dischargeEfficiency", degradationRate FROM assets WHERE userId = (SELECT id FROM users WHERE email = "dev@example.com") LIMIT 5');
console.log('Result:', JSON.stringify(result, null, 2));
if (result && result.rows) {
  console.log('Found', result.rows.length, 'assets:');
  console.log(JSON.stringify(result.rows, null, 2));
} else {
  console.log('No assets found or query failed');
}
