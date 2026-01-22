import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { batteryAssets } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth/utils';

interface RouteContext {
  params: Promise<{ id: string }>;
}

// POST /api/assets/[id]/duplicate - Duplicate a battery asset
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    // Check authentication - return 401 if not authenticated
    const { error, user } = await requireAuth();
    if (error) return error;

    const userId = user!.id;
    const params = await context.params;
    const assetId = parseInt(params.id);

    if (isNaN(assetId)) {
      return NextResponse.json(
        { error: 'Invalid asset ID' },
        { status: 400 }
      );
    }

    // Fetch the original asset
    const originalAssets = await db
      .select()
      .from(batteryAssets)
      .where(and(eq(batteryAssets.id, assetId), eq(batteryAssets.userId, userId)))
      .limit(1);

    if (originalAssets.length === 0) {
      return NextResponse.json(
        { error: 'Asset not found' },
        { status: 404 }
      );
    }

    const originalAsset = originalAssets[0];

    // Create a duplicate with " (Copy)" appended to the name
    const duplicateName = `${originalAsset.name} (Copy)`;

    const result = await db
      .insert(batteryAssets)
      .values({
        userId,
        name: duplicateName,
        epcoRegion: originalAsset.epcoRegion,
        powerCapacityMw: originalAsset.powerCapacityMw,
        energyCapacityMwh: originalAsset.energyCapacityMwh,
        durationHours: originalAsset.durationHours,
        roundTripEfficiency: originalAsset.roundTripEfficiency,
        minSoc: originalAsset.minSoc,
        maxSoc: originalAsset.maxSoc,
        degradationCost: originalAsset.degradationCost,
        isActive: false, // Start as inactive to avoid confusion
      })
      .returning();

    return NextResponse.json({ asset: result[0] }, { status: 201 });
  } catch (error) {
    console.error('Error duplicating asset:', error);
    return NextResponse.json(
      { error: 'Failed to duplicate asset' },
      { status: 500 }
    );
  }
}
