import { db } from './lib/db/index.js';
import { assets } from './lib/db/schema.js';

const result = await db.select().from(assets).limit(5);
console.log('Found', result.length, 'assets:');
console.log(JSON.stringify(result, null, 2));

process.exit(0);
