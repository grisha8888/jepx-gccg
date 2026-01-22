import { createClient } from '@libsql/client';

const db = createClient({
  url: 'file:./features.db'
});

const feature = await db.execute({
  sql: 'SELECT * FROM features WHERE id = ?',
  args: [86]
});

console.log(JSON.stringify(feature.rows[0], null, 2));

await db.close();