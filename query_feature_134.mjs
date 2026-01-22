import { createClient } from '@libsql/client';

const client = createClient({
  url: 'file:features.db'
});

const result = await client.execute('SELECT * FROM features WHERE id = 134');
console.log(JSON.stringify(result.rows[0], null, 2));
await client.close();
