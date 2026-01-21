import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { batteryAssets } from '@/lib/db/schema';
import { desc, eq } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth-utils';

// GET /api/assets - List user's battery assets
export async function GET(request: NextRequest) {
  try {
    // Check authentication - return 401 if not authenticated
    const { error, user } = await requireAuth();
    if (error) return error;

    const userId = user!.id;

    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    // Query battery assets for this user
    const results = await db
      .select()
      .from(batteryAssets)
      .where(eq(batteryAssets.userId, userId))
      .orderBy(desc(batteryAssets.createdAt))
      .limit(limit)
      .offset(offset);

    return NextResponse.json({
      assets: results,
      pagination: {
        limit,
        offset,
        hasMore: results.length === limit,
      },
    });
  } catch (error) {
    console.error('Error fetching assets:', error);
    return NextResponse.json(
      { error: 'Failed to fetch assets' },
      { status: 500 }
    );
  }
}

// POST /api/assets - Create a new battery asset
export async function POST(request: NextRequest) {
  try {
    // Check authentication - return 401 if not authenticated
    const { error, user } = await requireAuth();
    if (error) return error;

    const userId = user!.id;

    const body = await request.json();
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
    } = body;

    // Validate required fields
    if (!name || !epcoRegion || !powerCapacityMw || !energyCapacityMwh || !durationHours || !roundTripEfficiency) {
      return NextResponse.json(
        { error: 'Missing required fields: name, epcoRegion, powerCapacityMw, energyCapacityMwh, durationHours, roundTripEfficiency' },
        { status: 400 }
      );
    }

    // Create the battery asset
    const result = await db
      .insert(batteryAssets)
      .values({
        userId,
        name,
        epcoRegion,
        powerCapacityMw,
        energyCapacityMwh,
        durationHours,
        roundTripEfficiency,
        minSoc: minSoc || '0.1',
        maxSoc: maxSoc || '0.9',
        degradationCost: degradationCost || '0',
      })
      .returning();

    return NextResponse.json({ asset: result[0] }, { status: 201 });
  } catch (error) {
    console.error('Error creating asset:', error);
    return NextResponse.json(
      { error: 'Failed to create asset' },
      { status: 500 }
    );
  }
}
