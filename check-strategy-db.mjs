import postgres from 'postgres';

const connectionString = 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading';
const sql = postgres(connectionString);

try {
  const result = await sql`SELECT id, name, "userId" FROM strategies WHERE id = 15`;
  console.log('Strategy ID 15:');
  console.log(JSON.stringify(result, null, 2));

  await sql.end();
} catch (error) {
  console.error('Error:', error);
  process.exit(1);
}
