import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL!);

(async () => {
  const features = await sql`
    SELECT id, category, name, description, steps
    FROM features
    WHERE id = 141
  `;
  console.log(JSON.stringify(features, null, 2));
  await sql.end();
})();
