import { db } from './lib/db';
import { strategy } from './lib/db/schema';
import { eq } from 'drizzle-orm';

async function deleteTestStrategy() {
  try {
    // Delete the test strategy created during regression testing
    const deleted = await db.delete(strategy).where(eq(strategy.name, 'TEST_STRATEGY_001'));
    console.log('Deleted test strategy TEST_STRATEGY_001');
  } catch (error) {
    console.error('Error:', error);
  }
}

deleteTestStrategy();
