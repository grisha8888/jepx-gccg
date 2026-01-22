const db = require('./lib/db/index').db;
const { simulations, assets, strategies } = require('./lib/db/index');
const { eq, desc } = require('drizzle-orm');

async function addTestSimulation() {
  try {
    console.log('✅ Connected to database');

    // Check for existing simulations
    const existingSims = await db.select({
      id: simulations.id,
      name: simulations.name,
      status: simulations.status
    })
    .from(simulations)
    .orderBy(desc(simulations.createdAt))
    .limit(5);

    console.log('\n📊 Existing simulations:');
    if (existingSims.length === 0) {
      console.log('  No simulations found');
    } else {
      existingSims.forEach(sim => {
        console.log(`  - ${sim.name} (ID: ${sim.id}, Status: ${sim.status})`);
      });
    }

    // Get a valid asset and strategy
    const assetList = await db.select({ id: assets.id }).from(assets).limit(1);
    const strategyList = await db.select({ id: strategies.id }).from(strategies).limit(1);

    let assetId = null;
    let strategyId = null;

    if (assetList.length > 0) {
      assetId = assetList[0].id;
      console.log(`\n✅ Found asset: ${assetId}`);
    } else {
      console.log('\n⚠️  No assets found');
    }

    if (strategyList.length > 0) {
      strategyId = strategyList[0].id;
      console.log(`✅ Found strategy: ${strategyId}`);
    } else {
      console.log('⚠️  No strategies found');
    }

    // Create a test simulation
    const now = new Date();
    const newSim = await db.insert(simulations).values({
      name: 'FEATURE_21_TEST_SIMULATION',
      status: 'completed',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-31'),
      assetId: assetId,
      strategyId: strategyId,
      createdBy: 1,
      createdAt: now,
      updatedAt: now
    }).returning();

    console.log(`\n✅ Created test simulation: ${newSim[0].name} (ID: ${newSim[0].id})`);

    // Verify the simulation was created
    const verifyResult = await db.select({
      id: simulations.id,
      name: simulations.name,
      status: simulations.status,
      createdAt: simulations.createdAt
    })
    .from(simulations)
    .where(eq(simulations.name, 'FEATURE_21_TEST_SIMULATION'));

    console.log('\n🔍 Verification:');
    console.log(`  Simulation found: ${verifyResult.length > 0 ? '✅' : '❌'}`);
    if (verifyResult.length > 0) {
      console.log(`  Details:`, verifyResult[0]);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  }
}

addTestSimulation();
