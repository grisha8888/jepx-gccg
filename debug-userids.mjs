// Quick debug script to check userId in database
import { pgTable, text, serial, integer, boolean, decimal, timestamp, jsonb } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const connectionString = 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading';
const client = postgres(connectionString);
const db = drizzle(client);

// Query simulation IDs 3, 4, 7, 8 to check userId
const result = await client`
  SELECT id, name, user_id
  FROM simulations
  WHERE id IN (1, 2, 3, 4, 7, 8)
  ORDER BY id
`;

console.log('\n=== Simulation Ownership ===');
console.table(result);

console.log('\nExpected userId for dev user: dev-test-user-001');
console.log('Expected userId for user1: user1');

await client.end();
process.exit(0);
