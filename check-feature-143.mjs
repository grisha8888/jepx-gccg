import { db } from './lib/db/index.js';
import { features } from './lib/db/schema.js';
import { eq } from 'drizzle-orm';

const result = await db.select().from(features).where(eq(features.id, 143));
console.log(JSON.stringify(result, null, 2));
process.exit(0);
