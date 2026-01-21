import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { simulations, batteryAssets, strategies } from '@/lib/db/schema';
import { desc, eq, and } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth-utils';

// GET /api/simulations - List user's simulations
export async function GET(request: NextRequest) {
  try {
    // Check authentication - return 401 if not authenticated
    const { error, user } = await requireAuth();
    if (error) return error;

    const userId = user!.id;

    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '5', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    // Query simulations with related asset and strategy names
    const results = await db
      .select({
        id: simulations.id,
        name: simulations.name,
        status: simulations.status,
        netPnl: simulations.netPnl,
        startDate: simulations.startDate,
        endDate: simulations.endDate,
        createdAt: simulations.createdAt,
        completedAt: simulations.completedAt,
        totalRevenue: simulations.totalRevenue,
        totalCost: simulations.totalCost,
        totalCycles: simulations.totalCycles,
        avgDailyPnl: simulations.avgDailyPnl,
        batteryAssetId: simulations.batteryAssetId,
        strategyId: simulations.strategyId,
        batteryAssetName: batteryAssets.name,
        strategyName: strategies.name,
      })
      .from(simulations)
      .leftJoin(batteryAssets, eq(simulations.batteryAssetId, batteryAssets.id))
      .leftJoin(strategies, eq(simulations.strategyId, strategies.id))
      .where(eq(simulations.userId, userId))
      .orderBy(desc(simulations.createdAt))
      .limit(limit)
      .offset(offset);

    return NextResponse.json({
      simulations: results,
      pagination: {
        limit,
        offset,
        hasMore: results.length === limit,
      },
    });
  } catch (error) {
    console.error('Error fetching simulations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch simulations' },
      { status: 500 }
    );
  }
}

// POST /api/simulations - Create a new simulation
export async function POST(request: NextRequest) {
  try {
    // Check authentication - return 401 if not authenticated
    const { error, user } = await requireAuth();
    if (error) return error;

    const userId = user!.id;

    const body = await request.json();
    const { name, batteryAssetId, strategyId, startDate, endDate } = body;

    // Validate required fields
    if (!name || !batteryAssetId || !strategyId || !startDate || !endDate) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Verify the asset belongs to the user
    const asset = await db
      .select()
      .from(batteryAssets)
      .where(and(eq(batteryAssets.id, batteryAssetId), eq(batteryAssets.userId, userId)))
      .limit(1);

    if (asset.length === 0) {
      return NextResponse.json(
        { error: 'Battery asset not found' },
        { status: 404 }
      );
    }

    // Verify the strategy belongs to the user
    const strategy = await db
      .select()
      .from(strategies)
      .where(and(eq(strategies.id, strategyId), eq(strategies.userId, userId)))
      .limit(1);

    if (strategy.length === 0) {
      return NextResponse.json(
        { error: 'Strategy not found' },
        { status: 404 }
      );
    }

    // Create the simulation
    const result = await db
      .insert(simulations)
      .values({
        userId,
        name,
        batteryAssetId,
        strategyId,
        startDate,
        endDate,
        status: 'pending',
      })
      .returning();

    return NextResponse.json({ simulation: result[0] }, { status: 201 });
  } catch (error) {
    console.error('Error creating simulation:', error);
    return NextResponse.json(
      { error: 'Failed to create simulation' },
      { status: 500 }
    );
  }
}
