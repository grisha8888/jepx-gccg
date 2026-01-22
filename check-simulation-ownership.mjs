import { db } from './lib/db.js';
import { simulations } from './lib/db/schema.js';
import { eq } from 'drizzle-orm';

async function checkSimulationOwnership() {
  console.log('Checking simulation ownership...\n');

  // Check simulation ID 4 (USER1_SECURITY_TEST_SIM_135)
  const sim4 = await db
    .select({
      id: simulations.id,
      name: simulations.name,
      userId: simulations.userId,
    })
    .from(simulations)
    .where(eq(simulations.id, 4))
    .limit(1);

  if (sim4.length > 0) {
    console.log('Simulation ID 4:');
    console.log('  Name:', sim4[0].name);
    console.log('  Owner userId:', sim4[0].userId);
    console.log('  Dev test user ID (from auth-utils.ts): dev-test-user-001');
    console.log('  Match?', sim4[0].userId === 'dev-test-user-001' ? 'YES ✅' : 'NO ❌');
  }

  console.log('\n--- All simulations in database ---');
  const allSims = await db
    .select({
      id: simulations.id,
      name: simulations.name,
      userId: simulations.userId,
    })
    .from(simulations)
    .orderBy(simulations.id);

  console.log('Total simulations:', allSims.length);
  console.log('\nSimulation ID | Name | User ID');
  console.log(''.padEnd(80, '-'));
  for (const sim of allSims) {
    console.log(`${String(sim.id).padEnd(13)} | ${sim.name.substring(0, 30).padEnd(30)} | ${sim.userId}`);
  }

  process.exit(0);
}

checkSimulationOwnership().catch(console.error);
