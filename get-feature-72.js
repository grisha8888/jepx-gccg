const { drizzle } = require('drizzle-orm/postgres-js');
const postgres = require('postgres');
const { features, eq } = require('./lib/db/schema');

const sql = postgres('postgresql://postgres:postgres@localhost:5432/shadow_trading');
const db = drizzle(sql);

async function getFeature() {
  const result = await db.select().from(features).where(eq(features.id, 72));
  console.log(JSON.stringify(result, null, 2));
  await sql.end();
}

getFeature().catch(console.error);
