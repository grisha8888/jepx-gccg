// Create a test simulation owned by a different user to test security
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const connectionString = 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading';
const client = postgres(connectionString);
const db = drizzle(client);

// First check the schema
const columns = await client`
  SELECT column_name
  FROM information_schema.columns
  WHERE table_name = 'simulations'
  ORDER BY ordinal_position
`;

console.log('\n=== Simulations Table Columns ===');
console.table(columns);

// Get existing asset and strategy IDs
const asset = await client`SELECT id FROM battery_assets LIMIT 1`;
const strategy = await client`SELECT id FROM strategies LIMIT 1`;

// Create a simulation owned by "different-user-123"
const result = await client`
  INSERT INTO simulations (name, user_id, battery_asset_id, strategy_id, start_date, end_date, status, net_pnl, total_revenue, total_cost, total_cycles, avg_daily_pnl, created_at, completed_at)
  VALUES (
    'FEATURE_95_SECURITY_TEST_OWNED_BY_OTHER_USER',
    'different-user-123',
    ${asset[0].id},
    ${strategy[0].id},
    '2025-01-01',
    '2025-01-02',
    'completed',
    100.00,
    500.00,
    400.00,
    1.0,
    100.00,
    NOW(),
    NOW()
  )
  RETURNING id, name, user_id
`;

console.log('\n=== Created Test Simulation ===');
console.table(result);
console.log('\nThis simulation is owned by: different-user-123');
console.log('Dev user (dev-test-user-001) should NOT be able to access it.');

await client.end();
process.exit(0);
