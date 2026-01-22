import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../lib/db/schema';

if (!process.env.DATABASE_URL) {
  console.log('DATABASE_URL not set');
  process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL);
const db = drizzle(sql, { schema });

(async () => {
  const result = await sql`
    SELECT id, priority, category, name, description, steps, passes, in_progress
    FROM features
    WHERE id = 136
  `;
  console.log(JSON.stringify(result, null, 2));
  await sql.end();
})();
