import postgres from 'postgres';

async function main() {
  const sql = postgres('postgresql://postgres:postgres@localhost:5432/features');
  const result = await sql`SELECT * FROM features WHERE id = 144`;
  console.log(JSON.stringify(result, null, 2));
  await sql.end();
}

main();
