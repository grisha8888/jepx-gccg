const { createClient } = require('@libsql/client');
const client = createClient({ url: 'file:features.db' });

const result = client.execute('SELECT id, name FROM assets WHERE name LIKE "%Mobile Test%" ORDER BY id DESC LIMIT 5');
console.log('Recent mobile test assets:');
console.log('Rows:', result.rows);
if (result.rows && result.rows.length > 0) {
  result.rows.forEach(r => console.log('  ID:', r.id, 'Name:', r.name));
} else {
  console.log('  No mobile test assets found');
}
