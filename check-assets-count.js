const { createClient } = require('@libsql/client');
const client = createClient({ url: 'file:features.db' });
const result = client.execute('SELECT COUNT(*) as count FROM assets WHERE userId = (SELECT id FROM users WHERE email = "dev@example.com")');
console.log('Dev user asset count:', result.rows[0].count);
