const { createClient } = require('@libsql/client');

async function addTestSimulation() {
  const client = createClient({ url: 'file:features.db' });

  try {
    console.log('✅ Connected to database');

    // Check for existing simulations
    const existingSims = client.execute(`
      SELECT id, name, status
      FROM simulations
      ORDER BY created_at DESC
      LIMIT 5
    `);

    console.log('\n📊 Existing simulations:');
    if (existingSims.rows.length === 0) {
      console.log('  No simulations found');
    } else {
      existingSims.rows.forEach(sim => {
        console.log(`  - ${sim.name} (ID: ${sim.id}, Status: ${sim.status})`);
      });
    }

    // Check if test simulation already exists
    const existing = client.execute(`
      SELECT id, name
      FROM simulations
      WHERE name = 'FEATURE_21_TEST_SIMULATION'
    `);

    if (existing.rows.length > 0) {
      console.log('\n⚠️  Test simulation already exists, skipping creation');
      console.log(`   ID: ${existing.rows[0].id}`);
      return;
    }

    // Get a valid asset and strategy
    const assets = client.execute('SELECT id FROM assets LIMIT 1');
    const strategies = client.execute('SELECT id FROM strategies LIMIT 1');

    let assetId = null;
    let strategyId = null;

    if (assets.rows.length > 0) {
      assetId = assets.rows[0].id;
      console.log(`\n✅ Found asset: ${assetId}`);
    } else {
      console.log('\n⚠️  No assets found');
    }

    if (strategies.rows.length > 0) {
      strategyId = strategies.rows[0].id;
      console.log(`✅ Found strategy: ${strategyId}`);
    } else {
      console.log('⚠️  No strategies found');
    }

    // Create a test simulation
    const now = new Date().toISOString();
    const result = client.execute({
      sql: `
        INSERT INTO simulations (name, status, start_date, end_date, asset_id, strategy_id, created_by, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        'FEATURE_21_TEST_SIMULATION',
        'completed',
        '2024-01-01',
        '2024-01-31',
        assetId,
        strategyId,
        1,
        now,
        now
      ]
    });

    const newId = result.lastInsertRowid;
    console.log(`\n✅ Created test simulation: FEATURE_21_TEST_SIMULATION (ID: ${newId})`);

    // Verify the simulation was created
    const verifyResult = client.execute({
      sql: 'SELECT id, name, status, created_at FROM simulations WHERE id = ?',
      args: [newId]
    });

    console.log('\n🔍 Verification:');
    console.log(`  Simulation found: ${verifyResult.rows.length > 0 ? '✅' : '❌'}`);
    if (verifyResult.rows.length > 0) {
      console.log('  Details:', verifyResult.rows[0]);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  }
}

addTestSimulation();
