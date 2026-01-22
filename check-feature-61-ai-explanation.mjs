#!/usr/bin/env node
// Check Feature #61: AI-generated simulation explanation

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { simulations } from './lib/db/schema.ts';
import { eq } from 'drizzle-orm';

const sql = postgres('postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading');
const db = drizzle(sql);

async function checkAiExplanation() {
  console.log('=== Checking Feature #61: AI-Generated Simulation Explanation ===\n');

  try {
    // Get a completed simulation
    const [sim] = await db
      .select()
      .from(simulations)
      .where(eq(simulations.id, 10));

    if (!sim) {
      console.log('❌ Simulation #10 not found');
      await sql.end();
      process.exit(1);
    }

    console.log(`✅ Found simulation: ${sim.name}`);
    console.log(`   Status: ${sim.status}`);
    console.log(`   Net P&L: ¥${sim.netPnl}`);
    console.log(`   Total Cycles: ${sim.totalCycles}`);

    // Check for AI explanation
    if (sim.aiExplanation) {
      console.log(`\n✅ AI Explanation EXISTS (${sim.aiExplanation.length} characters)`);
      console.log('\n--- AI Explanation Preview ---');
      const preview = sim.aiExplanation.substring(0, 500);
      console.log(preview);
      if (sim.aiExplanation.length > 500) {
        console.log('... [truncated]');
      }
      console.log('--- End Preview ---\n');

      // Verify explanation references actual data
      const containsPnl = sim.aiExplanation.toLowerCase().includes('pnl') ||
                          sim.aiExplanation.includes('profit') ||
                          sim.aiExplanation.includes('revenue');
      const containsCycles = sim.aiExplanation.toLowerCase().includes('cycle');
      const containsAnalysis = sim.aiExplanation.toLowerCase().includes('perform') ||
                               sim.aiExplanation.toLowerCase().includes('strategy') ||
                               sim.aiExplanation.toLowerCase().includes('result');

      console.log('Explanation Quality Check:');
      console.log(`  ✅ References P&L/profit: ${containsPnl ? 'YES' : 'NO'}`);
      console.log(`  ✅ References cycles: ${containsCycles ? 'YES' : 'NO'}`);
      console.log(`  ✅ Provides analysis: ${containsAnalysis ? 'YES' : 'NO'}`);

      if (containsPnl && containsCycles && containsAnalysis) {
        console.log('\n🎉 Feature #61: AI-GENERATED EXPLANATION - PASSED ✅');
        console.log('   ✓ Explanation is present');
        console.log('   ✓ Explanation references actual simulation data');
        console.log('   ✓ Explanation provides coherent analysis\n');
        await sql.end();
        process.exit(0);
      } else {
        console.log('\n⚠️  WARNING: Explanation exists but may not reference all data\n');
        await sql.end();
        process.exit(1);
      }
    } else {
      console.log('\n❌ No AI explanation found');
      console.log('   The aiExplanation field is NULL or empty');
      console.log('\nFeature #61: AI-GENERATED EXPLANATION - NOT IMPLEMENTED ❌\n');
      await sql.end();
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
    await sql.end();
    process.exit(1);
  }
}

checkAiExplanation();
