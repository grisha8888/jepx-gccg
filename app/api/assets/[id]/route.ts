import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { batteryAssets } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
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

    // Delete the asset
    await db
      .delete(batteryAssets)
      .where(eq(batteryAssets.id, assetId));

    return NextResponse.json({ success: true, message: 'Asset deleted' });
  } catch (error) {
    console.error('Error deleting asset:', error);
    return NextResponse.json(
      { error: 'Failed to delete asset' },
      { status: 500 }
    );
  }
}
