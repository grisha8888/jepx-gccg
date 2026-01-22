import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { batteryAssets } from './lib/db/schema.ts';
import { eq } from 'drizzle-orm';

const sql = postgres('postgresql://dev:dev@localhost:5432/jepx_shadow_trading');
const db = drizzle(sql);

const result = await db.select().from(batteryAssets).where(eq(batteryAssets.id, 33));
console.log('Asset ID 33 exists:', result.length > 0 ? 'YES' : 'NO');
if (result.length === 0) {
  console.log('✅ Asset successfully deleted from database');
} else {
  console.log('❌ Asset still exists in database:', result);
}
await sql.end();
