import { db } from './lib/db/index.ts';
import { features } from './lib/db/schema.ts';
import { eq } from 'drizzle-orm';

async function checkFeature60() {
  try {
    const result = await db.select().from(features).where(eq(features.id, 60));
    if (result.length > 0) {
      console.log(JSON.stringify(result[0], null, 2));
    } else {
      console.log('Feature #60 not found');
    }
  } catch (error) {
    console.error('Error:', error);
  }
  process.exit(0);
}

checkFeature60();
