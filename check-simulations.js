import { db } from './lib/db/index.js';
import { simulations } from './lib/db/schema.js';

async function checkSimulations() {
  const result = await db.select().from(simulations).limit(5);
  console.log('Found simulations:', result.length);
  if (result.length > 0) {
    console.log('First simulation:', result[0]);
    console.log('Simulation ID:', result[0].id);
  }
  process.exit(0);
}

checkSimulations().catch(console.error);
