/**
 * Feature #100 Final Verification: Deleting simulation removes daily results
 *
 * This script performs comprehensive verification of cascade delete functionality
 */

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const DATABASE_URL = process.env.JEPX_DATABASE_URL ||
  (process.env.DATABASE_URL?.includes('jepx_shadow_trading')
    ? process.env.DATABASE_URL
    : 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading');

const queryClient = postgres(DATABASE_URL);
const db = drizzle(queryClient);

async function verifyFeature100() {
  console.log('=== Feature #100: Final Verification ===\n');
  console.log('Testing: Deleting simulation removes daily results (cascade delete)\n');

  try {
    // Step 1: Verify database schema has cascade delete configured
    console.log('Step 1: Verify database schema...');
    const constraints = await queryClient`
      SELECT
        tc.table_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        rc.delete_rule
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
      JOIN information_schema.referential_constraints AS rc
        ON rc.constraint_name = tc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_name = 'simulation_daily_results'
        AND kcu.column_name = 'simulation_id'
    `;

    if (constraints.length === 0) {
      console.error('❌ ERROR: No foreign key constraint found on simulation_daily_results.simulation_id');
      process.exit(1);
    }

    const cascadeDelete = constraints.find(c => c.delete_rule === 'CASCADE');
    if (!cascadeDelete) {
      console.error('❌ ERROR: Foreign key does not have CASCADE delete rule');
      console.error('Current delete rule:', constraints[0].delete_rule);
      process.exit(1);
    }

    console.log('✓ Database schema has CASCADE delete configured\n');

    // Step 2: Verify test simulation exists with daily results
    console.log('Step 2: Check existing test data...');
    const testSimulation = await queryClient`
      SELECT id, name, status FROM simulations WHERE name = 'FEATURE_100_CASCADE_UI_TEST_DELETE_ME'
    `;

    if (testSimulation.length === 0) {
      console.log('Test simulation not found. Creating new test data...');

      // Get a test user
      const users = await queryClient`SELECT id FROM "user" LIMIT 1`;
      if (users.length === 0) {
        console.error('ERROR: No users found in database');
        process.exit(1);
      }
      const userId = users[0].id;

      // Create test asset
      const asset = await queryClient`
        INSERT INTO battery_assets (user_id, name, epco_region, power_capacity_mw, energy_capacity_mwh, duration_hours, round_trip_efficiency, min_soc, max_soc, degradation_cost, is_active)
        VALUES (${userId}, 'FEATURE_100_FINAL_TEST_ASSET', 'kyushu', 1.0, 2.0, 2.0, 0.85, 0.1, 0.9, 10, true)
        RETURNING id
      `;
      const assetId = asset[0].id;

      // Create test strategy
      const strategy = await queryClient`
        INSERT INTO strategies (user_id, name, description, strategy_type, min_spread_threshold, charge_start_period, charge_end_period, discharge_start_period, discharge_end_period, max_cycles_per_day, is_active)
        VALUES (${userId}, 'FEATURE_100_FINAL_TEST_STRATEGY', 'Test strategy for final verification', 'simple_arbitrage', 5, 1, 16, 25, 40, 2, true)
        RETURNING id
      `;
      const strategyId = strategy[0].id;

      // Create test simulation
      const simulation = await queryClient`
        INSERT INTO simulations (user_id, name, battery_asset_id, strategy_id, start_date, end_date, status, total_revenue, total_cost, net_pnl, total_cycles, avg_daily_pnl)
        VALUES (${userId}, 'FEATURE_100_CASCADE_UI_TEST_DELETE_ME', ${assetId}, ${strategyId}, '2025-01-20', '2025-01-22', 'completed', 1000.00, 800.00, 200.00, 3.0, 100.00)
        RETURNING id
      `;
      const simulationId = simulation[0].id;
      console.log(`✓ Created test simulation: ID ${simulationId}\n`);

      // Create daily results
      const dailyResults = await queryClient`
        INSERT INTO simulation_daily_results (simulation_id, date, charge_revenue, discharge_revenue, degradation_cost, net_pnl, cycles_used, avg_charge_price, avg_discharge_price, peak_spread)
        VALUES
          (${simulationId}, '2025-01-20', 200.00, 300.00, 20.00, 80.00, 1.0, 10.00, 15.00, 50.00),
          (${simulationId}, '2025-01-21', 250.00, 350.00, 20.00, 80.00, 1.0, 11.00, 16.00, 55.00),
          (${simulationId}, '2025-01-22', 220.00, 330.00, 20.00, 90.00, 1.0, 10.50, 15.50, 52.00)
        RETURNING *
      `;
      console.log(`✓ Created ${dailyResults.length} daily results for simulation ${simulationId}\n`);
    } else {
      console.log(`✓ Found existing test simulation: ID ${testSimulation[0].id}\n`);
    }

    // Step 3: Count daily results before deletion
    console.log('Step 3: Count daily results before deletion...');
    const simulationId = testSimulation[0]?.id || (await queryClient`SELECT id FROM simulations WHERE name = 'FEATURE_100_CASCADE_UI_TEST_DELETE_ME'`)[0].id;

    const resultsBefore = await queryClient`
      SELECT COUNT(*) as count FROM simulation_daily_results WHERE simulation_id = ${simulationId}
    `;
    console.log(`✓ Daily results count before deletion: ${resultsBefore[0].count}\n`);

    if (parseInt(resultsBefore[0].count) === 0) {
      console.error('❌ ERROR: No daily results found for test simulation');
      process.exit(1);
    }

    // Step 4: Delete the simulation
    console.log('Step 4: Delete the simulation...');
    await queryClient`
      DELETE FROM simulations WHERE id = ${simulationId}
    `;
    console.log(`✓ Simulation ${simulationId} deleted\n`);

    // Step 5: Verify simulation is gone
    console.log('Step 5: Verify simulation is deleted...');
    const simAfter = await queryClient`
      SELECT COUNT(*) as count FROM simulations WHERE id = ${simulationId}
    `;
    if (parseInt(simAfter[0].count) !== 0) {
      console.error('❌ ERROR: Simulation still exists after deletion');
      process.exit(1);
    }
    console.log('✓ Simulation successfully deleted\n');

    // Step 6: Verify daily results are also deleted (CASCADE)
    console.log('Step 6: Verify cascade delete worked...');
    const resultsAfter = await queryClient`
      SELECT COUNT(*) as count FROM simulation_daily_results WHERE simulation_id = ${simulationId}
    `;
    console.log(`✓ Daily results count after deletion: ${resultsAfter[0].count}\n`);

    if (parseInt(resultsAfter[0].count) !== 0) {
      console.error('❌ ERROR: Daily results still exist after simulation deletion!');
      console.error('Expected: 0, Got:', resultsAfter[0].count);
      console.error('CASCADE DELETE IS NOT WORKING!');
      process.exit(1);
    }

    // Step 7: Verify orphaned records don't exist
    console.log('Step 7: Verify no orphaned daily results exist...');
    const orphans = await queryClient`
      SELECT COUNT(*) as count FROM simulation_daily_results
      WHERE simulation_id NOT IN (SELECT id FROM simulations)
    `;
    console.log(`✓ Orphaned daily results count: ${orphans[0].count}\n`);

    if (parseInt(orphans[0].count) !== 0) {
      console.warn('⚠ WARNING: Found orphaned daily results in database');
      console.warn('This may be from other tests, but worth investigating');
    }

    // Success!
    console.log('=== VERIFICATION PASSED ✅ ===\n');
    console.log('Feature #100: "Deleting simulation removes daily results" is WORKING!\n');
    console.log('Summary:');
    console.log('- Database schema has CASCADE delete configured ✓');
    console.log('- Daily results are automatically deleted when simulation is deleted ✓');
    console.log('- No orphaned records remain after deletion ✓\n');

    // Cleanup test data
    console.log('Cleanup: Removing test asset and strategy...');
    await queryClient`DELETE FROM strategies WHERE name = 'FEATURE_100_FINAL_TEST_STRATEGY'`;
    await queryClient`DELETE FROM battery_assets WHERE name = 'FEATURE_100_FINAL_TEST_ASSET'`;
    await queryClient`DELETE FROM strategies WHERE name = 'FEATURE_100_UI_TEST_STRATEGY'`;
    await queryClient`DELETE FROM battery_assets WHERE name = 'FEATURE_100_UI_TEST_ASSET'`;
    console.log('✓ Cleanup complete\n');

  } catch (error) {
    console.error('❌ VERIFICATION FAILED:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await queryClient.end();
  }
}

// Run the verification
verifyFeature100().then(() => {
  console.log('Verification completed successfully!');
  process.exit(0);
}).catch((error) => {
  console.error('Verification failed:', error);
  process.exit(1);
});
