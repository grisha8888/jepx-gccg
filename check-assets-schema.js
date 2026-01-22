const { createClient } = require('@libsql/client');
const client = createClient({ url: 'file:features.db' });

// Check users
const users = client.execute('SELECT * FROM users WHERE email = "dev@example.com"');
console.log('Users:', JSON.stringify(users, null, 2));

// Check assets
const assets = client.execute('SELECT * FROM assets LIMIT 5');
console.log('Assets:', JSON.stringify(assets, null, 2));
