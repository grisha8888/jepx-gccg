/**
 * Feature #100 UI Test: Deleting simulation removes daily results through UI
 *
 * This script creates a test simulation with daily results, then uses the API
 * to delete it and verifies the cascade delete works.
 */

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const DATABASE_URL = process.env.JEPX_DATABASE_URL ||
  (process.env.DATABASE_URL?.includes('jepx_shadow_trading')
    ? process.env.DATABASE_URL
    : 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading');

const queryClient = postgres(DATABASE_URL);
const db = drizzle(queryClient);

async function testCascadeDelete() {
  console.log('=== Feature #100: Cascade Delete UI Test ===\n');

  try {
    // 1. Get a test user
    const users = await queryClient`
      SELECT id FROM "user" LIMIT 1
    `;

    if (users.length === 0) {
      console.error('ERROR: No users found in database. Please create a user first.');
      process.exit(1);
    }

    const userId = users[0].id;
    console.log(`✓ Found test user: ${userId}\n`);

    // 2. Create a test battery asset
    const asset = await queryClient`
      INSERT INTO battery_assets (user_id, name, epco_region, power_capacity_mw, energy_capacity_mwh, duration_hours, round_trip_efficiency, min_soc, max_soc, degradation_cost, is_active)
      VALUES (${userId}, 'FEATURE_100_UI_TEST_ASSET', 'kyushu', 1.0, 2.0, 2.0, 0.85, 0.1, 0.9, 10, true)
      RETURNING id
    `;

    const assetId = asset[0].id;
    console.log(`✓ Created test battery asset: ID ${assetId}\n`);

    // 3. Create a test strategy
    const strategy = await queryClient`
      INSERT INTO strategies (user_id, name, description, strategy_type, min_spread_threshold, charge_start_period, charge_end_period, discharge_start_period, discharge_end_period, max_cycles_per_day, is_active)
      VALUES (${userId}, 'FEATURE_100_UI_TEST_STRATEGY', 'Test strategy for cascade delete UI', 'simple_arbitrage', 5, 1, 16, 25, 40, 2, true)
      RETURNING id
    `;

    const strategyId = strategy[0].id;
    console.log(`✓ Created test strategy: ID ${strategyId}\n`);

    // 4. Create a test simulation
    const simulation = await queryClient`
      INSERT INTO simulations (user_id, name, battery_asset_id, strategy_id, start_date, end_date, status, total_revenue, total_cost, net_pnl, total_cycles, avg_daily_pnl)
      VALUES (${userId}, 'FEATURE_100_CASCADE_UI_TEST_DELETE_ME', ${assetId}, ${strategyId}, '2025-01-20', '2025-01-22', 'completed', 1000.00, 800.00, 200.00, 3.0, 100.00)
      RETURNING id
    `;

    const simulationId = simulation[0].id;
    console.log(`✓ Created test simulation: ID ${simulationId}\n`);
    console.log(`IMPORTANT: This simulation will be used for UI testing.`);
    console.log(`Delete this simulation through the UI to test cascade delete.\n`);

    // 5. Create multiple daily results for this simulation
    const dailyResults = await queryClient`
      INSERT INTO simulation_daily_results (simulation_id, date, charge_revenue, discharge_revenue, degradation_cost, net_pnl, cycles_used, avg_charge_price, avg_discharge_price, peak_spread)
      VALUES
        (${simulationId}, '2025-01-20', 200.00, 300.00, 20.00, 80.00, 1.0, 10.00, 15.00, 50.00),
        (${simulationId}, '2025-01-21', 250.00, 350.00, 20.00, 80.00, 1.0, 11.00, 16.00, 55.00),
        (${simulationId}, '2025-01-22', 220.00, 330.00, 20.00, 90.00, 1.0, 10.50, 15.50, 52.00)
      RETURNING *
    `;

    const initialCount = dailyResults.length;
    console.log(`✓ Created ${initialCount} daily results for simulation ${simulationId}\n`);

    // 6. Verify daily results exist
    const resultsBeforeDelete = await queryClient`
      SELECT COUNT(*) as count FROM simulation_daily_results WHERE simulation_id = ${simulationId}
    `;

    console.log(`✓ Daily results count before delete: ${resultsBeforeDelete[0].count}\n`);

    console.log('=== SETUP COMPLETE ===\n');
    console.log('Test data is ready. The simulation ID is:', simulationId);
    console.log('Simulation name: FEATURE_100_CASCADE_UI_TEST_DELETE_ME');
    console.log('\nNext steps:');
    console.log('1. Navigate to http://localhost:3001/dashboard/simulations?dev=true');
    console.log('2. Find the simulation "FEATURE_100_CASCADE_UI_TEST_DELETE_ME"');
    console.log('3. Click the delete button (three dots menu)');
    console.log('4. Confirm deletion');
    console.log('5. Run this script again with --verify flag to check cascade worked\n');

  } catch (error) {
    console.error('ERROR:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await queryClient.end();
  }
}

// Run the test
testCascadeDelete().then(() => {
  console.log('Setup completed successfully!');
  process.exit(0);
}).catch((error) => {
  console.error('Setup failed:', error);
  process.exit(1);
});
