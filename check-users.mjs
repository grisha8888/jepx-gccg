import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { user } from './lib/db/schema.js';

const sql = postgres(process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading');
const db = drizzle(sql);

async function checkUsers() {
  const users = await db.select({ email: user.email, createdAt: user.createdAt }).from(user).limit(5);
  console.log('Existing users:', JSON.stringify(users, null, 2));
  await sql.end();
}

checkUsers().catch(console.error);
