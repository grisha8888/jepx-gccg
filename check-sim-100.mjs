import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const DATABASE_URL = process.env.JEPX_DATABASE_URL ||
  (process.env.DATABASE_URL?.includes('jepx_shadow_trading')
    ? process.env.DATABASE_URL
    : 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading');

const queryClient = postgres(DATABASE_URL);

const result = await queryClient`
  SELECT id, name, status, user_id FROM simulations WHERE name LIKE '%FEATURE_100%' ORDER BY id DESC LIMIT 5
`;

console.log('Recent FEATURE_100 simulations:');
console.table(result);

await queryClient.end();
