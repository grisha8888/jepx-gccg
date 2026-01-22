import { pgTable, serial, text, timestamp, date, integer, decimal, boolean, json } from 'drizzle-orm/pg-core';

// Simple database check using the existing setup
import { db } from './lib/db/index.js';
import { simulations, batteryAssets, strategies } from './lib/db/schema.js';
import { eq } from 'drizzle-orm';

async function checkAndCreateSimulation() {
  try {
    // Check for existing simulations for dev user
    const existingSims = await db
      .select()
      .from(simulations)
      .where(eq(simulations.userId, 'dev-test-user-001'))
      .limit(1);

    if (existingSims.length > 0) {
      console.log('Found existing simulation:', existingSims[0]);
      return existingSims[0];
    }

    console.log('No simulations found for dev user. Need to create one first.');
    return null;
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

checkAndCreateSimulation()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
