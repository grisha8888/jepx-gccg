import Database from 'better-sqlite3';

const db = new Database('features.db');

// Wait, that's the features database. I need PostgreSQL.

import pg from 'pg';
const { Client } = pg;

const client = new Client({
  host: 'localhost',
  port: 5433,
  database: 'jepx_shadow_trading',
  user: 'postgres',
  password: 'postgres',
});

async function deleteUser() {
  await client.connect();

  console.log('Deleting test user...');

  await client.query('DELETE FROM "account" WHERE "userId" IN (SELECT id FROM "user" WHERE email = $1)', ['test@nocodegdn.com']);
  await client.query('DELETE FROM "user" WHERE email = $1', ['test@nocodegdn.com']);

  console.log('✅ Test user deleted');

  await client.end();
}

deleteUser().catch(console.error);
