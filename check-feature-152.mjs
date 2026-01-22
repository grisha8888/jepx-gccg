import { getDb } from './lib/db/index.ts';
import { features } from './lib/db/schema.ts';
import { eq } from 'drizzle-orm';

const db = getDb();
const result = await db.select().from(features).where(eq(features.id, 152));
console.log(JSON.stringify(result, null, 2));
process.exit(0);
