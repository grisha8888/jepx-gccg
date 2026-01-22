import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { batteryAssets, simulations } from '@/lib/db/schema';
import { eq, and, count } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth-utils';

// GET /api/assets/[id] - Get a single battery asset by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication
    const { error, user } = await requireAuth();
    if (error) return error;

    const { id } = await params;
    const assetId = parseInt(id, 10);

    if (isNaN(assetId)) {
      return NextResponse.json(
        { error: 'Invalid asset ID' },
        { status: 400 }
      );
    }

    const userId = user!.id;

    // Query the asset - must belong to the current user
    const results = await db
      .select()
      .from(batteryAssets)
      .where(
        and(
          eq(batteryAssets.id, assetId),
          eq(batteryAssets.userId, userId)
        )
      )
      .limit(1);

    if (results.length === 0) {
      return NextResponse.json(
        { error: 'Asset not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ asset: results[0] });
  } catch (error) {
    console.error('Error fetching asset:', error);
    return NextResponse.json(
      { error: 'Failed to fetch asset' },
      { status: 500 }
    );
  }
}

// PUT /api/assets/[id] - Update a battery asset
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication
    const { error, user } = await requireAuth();
    if (error) return error;

    const { id } = await params;
    const assetId = parseInt(id, 10);

    if (isNaN(assetId)) {
      return NextResponse.json(
        { error: 'Invalid asset ID' },
        { status: 400 }
      );
    }

    const userId = user!.id;
    const body = await request.json();

    // First check if the asset exists and belongs to the user
    const existing = await db
      .select()
      .from(batteryAssets)
      .where(
        and(
          eq(batteryAssets.id, assetId),
          eq(batteryAssets.userId, userId)
        )
      )
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Asset not found' },
        { status: 404 }
      );
    }

    // Update the asset
    const {
      name,
      epcoRegion,
      powerCapacityMw,
      energyCapacityMwh,
      durationHours,
      roundTripEfficiency,
      minSoc,
      maxSoc,
      degradationCost,
      isActive,
    } = body;

    const result = await db
      .update(batteryAssets)
      .set({
        ...(name !== undefined && { name }),
        ...(epcoRegion !== undefined && { epcoRegion }),
        ...(powerCapacityMw !== undefined && { powerCapacityMw }),
        ...(energyCapacityMwh !== undefined && { energyCapacityMwh }),
        ...(durationHours !== undefined && { durationHours }),
        ...(roundTripEfficiency !== undefined && { roundTripEfficiency }),
        ...(minSoc !== undefined && { minSoc }),
        ...(maxSoc !== undefined && { maxSoc }),
        ...(degradationCost !== undefined && { degradationCost }),
        ...(isActive !== undefined && { isActive }),
        updatedAt: new Date(),
      })
      .where(eq(batteryAssets.id, assetId))
      .returning();

    return NextResponse.json({ asset: result[0] });
  } catch (error) {
    console.error('Error updating asset:', error);
    return NextResponse.json(
      { error: 'Failed to update asset' },
      { status: 500 }
    );
  }
}

// DELETE /api/assets/[id] - Delete a battery asset
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication
    const { error, user } = await requireAuth();
    if (error) return error;

    const { id } = await params;
    const assetId = parseInt(id, 10);

    if (isNaN(assetId)) {
      return NextResponse.json(
        { error: 'Invalid asset ID' },
        { status: 400 }
      );
    }

    const userId = user!.id;

    // First check if the asset exists and belongs to the user
    const existing = await db
      .select()
      .from(batteryAssets)
      .where(
        and(
          eq(batteryAssets.id, assetId),
          eq(batteryAssets.userId, userId)
        )
      )
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Asset not found' },
        { status: 404 }
      );
    }

    const asset = existing[0];

    // Check for dependent simulations
    const simulationCount = await db
      .select({ count: count() })
      .from(simulations)
      .where(eq(simulations.batteryAssetId, assetId))
      .then((rows) => rows[0]?.count || 0);

    if (simulationCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete asset "${asset.name}" because it is used in ${simulationCount} simulation${simulationCount > 1 ? 's' : ''}. Please delete the related simulations first.`,
          hasDependencies: true,
          simulationCount,
        },
        { status: 409 } // Conflict status code
      );
    }

    // Delete the asset
    await db
      .delete(batteryAssets)
      .where(eq(batteryAssets.id, assetId));

    return NextResponse.json({ success: true, message: 'Asset deleted' });
  } catch (error: any) {
    console.error('Error deleting asset:', error);

    // Check if it's a foreign key constraint error
    if (error?.code === '23503') {
      return NextResponse.json(
        {
          error: 'Cannot delete asset because it is referenced by other records (simulations, strategies, etc.). Please delete these records first.',
          hasDependencies: true,
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to delete asset' },
      { status: 500 }
    );
  }
}
