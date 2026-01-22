import { db } from './lib/db/index.js';
import { simulations } from './lib/db/schema.js';
import { eq } from 'drizzle-orm';

async function verifyRerun() {
  const result = await db
    .select()
    .from(simulations)
    .where(eq(simulations.id, 11))
    .limit(1);

  if (result.length > 0) {
    const sim = result[0];
    console.log('✅ New simulation created successfully!');
    console.log('ID:', sim.id);
    console.log('Name:', sim.name);
    console.log('Battery Asset ID:', sim.batteryAssetId);
    console.log('Strategy ID:', sim.strategyId);
    console.log('Start Date:', sim.startDate);
    console.log('End Date:', sim.endDate);
    console.log('Status:', sim.status);
    console.log('\n✅ Name has "(Re-run)" suffix:', sim.name.includes('(Re-run)'));
    process.exit(0);
  } else {
    console.log('❌ Simulation not found');
    process.exit(1);
  }
}

verifyRerun().catch(console.error);
