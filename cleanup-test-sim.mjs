// Clean up test simulation
import postgres from 'postgres';

const connectionString = 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading';
const client = postgres(connectionString);

await client`DELETE FROM simulations WHERE id = 13`;
console.log('Deleted test simulation ID 13 (owned by different-user-123)');

await client.end();
process.exit(0);
