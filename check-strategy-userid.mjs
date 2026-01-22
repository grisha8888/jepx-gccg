import postgres from 'postgres';

const connectionString = 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading';
const sql = postgres(connectionString);

try {
  const result = await sql`SELECT id, name, user_id FROM strategies WHERE id = 15`;
  console.log('Strategy ID 15:');
  console.log(JSON.stringify(result, null, 2));

  console.log('\nAll strategies and their user_ids:');
  const allStrategies = await sql`SELECT id, name, user_id FROM strategies ORDER BY id DESC LIMIT 5`;
  console.table(allStrategies);

  await sql.end();
} catch (error) {
  console.error('Error:', error);
  process.exit(1);
}
