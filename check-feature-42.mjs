import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { batteryAssets } from './lib/db/schema.ts';
import { eq } from 'drizzle-orm';

const sql = postgres(process.env.DATABASE_URL);
const db = drizzle(sql);

const asset = await db.select().from(batteryAssets).where(eq(batteryAssets.id, 36)).limit(1);

console.log('Asset ID 36:');
console.log('Name:', asset[0].name);
console.log('Power Capacity:', asset[0].powerCapacityMw, 'MW');
console.log('Energy Capacity:', asset[0].energyCapacityMwh, 'MWh');

await sql.end();
