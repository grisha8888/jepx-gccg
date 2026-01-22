import { Client } from 'pg';

const client = new Client({
  host: process.env.PGHOST || 'localhost',
  port: process.env.PGPORT || 5432,
  database: process.env.PGDATABASE || 'jepx_trading',
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'postgres'
});

await client.connect();

const result = await client.query(`
  SELECT id, priority, category, name, description, passes, in_progress
  FROM features
  WHERE in_progress = true
  ORDER BY priority
`);

console.log('Features currently in progress:');
console.log(JSON.stringify(result.rows, null, 2));

await client.end();
