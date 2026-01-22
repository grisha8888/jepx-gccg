import { db } from './lib/db/index.js';
import { strategies } from './lib/db/schema.js';
import { eq } from 'drizzle-orm';

const strategy = await db
  .select()
  .from(strategies)
  .where(eq(strategies.id, 15))
  .limit(1);

console.log('Strategy ID 15:');
console.log(JSON.stringify(strategy[0], null, 2));

process.exit(0);
