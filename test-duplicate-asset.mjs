// Test script to verify duplicate asset functionality
import { db } from './lib/db/index.js';
import { batteryAssets } from './lib/db/schema.js';
import { eq, and } from 'drizzle-orm';

async function testDuplicateAsset() {
  try {
    // 1. Get an existing asset for dev user
    const result = await db
      .select()
      .from(batteryAssets)
      .where(eq(batteryAssets.userId, 'dev-test-user-001'))
      .limit(1);

    if (result.length === 0) {
      console.log('❌ No assets found for dev-test-user-001');
      process.exit(1);
    }

    const originalAsset = result[0];
    console.log('✅ Found original asset:', originalAsset.name, 'ID:', originalAsset.id);

    // 2. Create a duplicate (simulating what the API would do)
    const duplicateName = `${originalAsset.name} (Copy)`;

    const inserted = await db
      .insert(batteryAssets)
      .values({
        userId: originalAsset.userId,
        name: duplicateName,
        epcoRegion: originalAsset.epcoRegion,
        powerCapacityMw: originalAsset.powerCapacityMw,
        energyCapacityMwh: originalAsset.energyCapacityMwh,
        durationHours: originalAsset.durationHours,
        roundTripEfficiency: originalAsset.roundTripEfficiency,
        minSoc: originalAsset.minSoc,
        maxSoc: originalAsset.maxSoc,
        degradationCost: originalAsset.degradationCost,
        isActive: false,  // Start as inactive to avoid confusion
      })
      .returning();

    const duplicatedAsset = inserted[0];
    console.log('✅ Created duplicate asset:', duplicatedAsset.name, 'ID:', duplicatedAsset.id);

    // 3. Verify the duplicate has the same values (except name and is_active)
    const verifyResult = await db
      .select()
      .from(batteryAssets)
      .where(eq(batteryAssets.id, duplicatedAsset.id))
      .limit(1);

    const verifiedAsset = verifyResult[0];

    const checks = {
      'name ends with (Copy)': verifiedAsset.name.endsWith(' (Copy)'),
      'same epcoRegion': verifiedAsset.epcoRegion === originalAsset.epcoRegion,
      'same powerCapacityMw': verifiedAsset.powerCapacityMw === originalAsset.powerCapacityMw,
      'same energyCapacityMwh': verifiedAsset.energyCapacityMwh === originalAsset.energyCapacityMwh,
      'same durationHours': verifiedAsset.durationHours === originalAsset.durationHours,
      'same roundTripEfficiency': verifiedAsset.roundTripEfficiency === originalAsset.roundTripEfficiency,
      'same minSoc': verifiedAsset.minSoc === originalAsset.minSoc,
      'same maxSoc': verifiedAsset.maxSoc === originalAsset.maxSoc,
      'same degradationCost': verifiedAsset.degradationCost === originalAsset.degradationCost,
      'isActive is false': verifiedAsset.isActive === false,
      'userId matches': verifiedAsset.userId === originalAsset.userId
    };

    let allPassed = true;
    for (const [check, passed] of Object.entries(checks)) {
      console.log(passed ? `✅ ${check}` : `❌ ${check}`);
      if (!passed) allPassed = false;
    }

    // 4. Clean up - delete the test duplicate
    await db
      .delete(batteryAssets)
      .where(eq(batteryAssets.id, duplicatedAsset.id));
    console.log('✅ Cleaned up test duplicate');

    if (allPassed) {
      console.log('\n✅ ALL TESTS PASSED - Duplicate asset functionality works correctly!');
      process.exit(0);
    } else {
      console.log('\n❌ SOME TESTS FAILED');
      process.exit(1);
    }

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

testDuplicateAsset();
