import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { simulations, batteryAssets, strategies, simulationDailyResults } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth-utils';

// GET /api/simulations/[id] - Get a single simulation with results
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication - return 401 if not authenticated
    const { error, user } = await requireAuth();
    if (error) return error;

    const userId = user!.id;
    const { id } = await params;
    const simulationId = parseInt(id, 10);

    if (isNaN(simulationId)) {
      return NextResponse.json(
        { error: 'Invalid simulation ID' },
        { status: 400 }
      );
    }

    // Get simulation with related asset and strategy names
    const simulationResult = await db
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
        resultSummary: simulations.resultSummary,
        aiExplanation: simulations.aiExplanation,
        batteryAssetId: simulations.batteryAssetId,
        strategyId: simulations.strategyId,
        batteryAssetName: batteryAssets.name,
        batteryAsset: {
          id: batteryAssets.id,
          name: batteryAssets.name,
          epcoRegion: batteryAssets.epcoRegion,
          powerCapacityMw: batteryAssets.powerCapacityMw,
          energyCapacityMwh: batteryAssets.energyCapacityMwh,
          roundTripEfficiency: batteryAssets.roundTripEfficiency,
        },
        strategyName: strategies.name,
        strategy: {
          id: strategies.id,
          name: strategies.name,
          description: strategies.description,
          strategyType: strategies.strategyType,
        },
      })
      .from(simulations)
      .leftJoin(batteryAssets, eq(simulations.batteryAssetId, batteryAssets.id))
      .leftJoin(strategies, eq(simulations.strategyId, strategies.id))
      .where(and(eq(simulations.id, simulationId), eq(simulations.userId, userId)))
      .limit(1);

    if (simulationResult.length === 0) {
      return NextResponse.json(
        { error: 'Simulation not found' },
        { status: 404 }
      );
    }

    // Get daily results for this simulation
    const dailyResults = await db
      .select()
      .from(simulationDailyResults)
      .where(eq(simulationDailyResults.simulationId, simulationId))
      .orderBy(simulationDailyResults.date);

    const simulation = {
      ...simulationResult[0],
      dailyResults,
    };

    return NextResponse.json({ simulation });
  } catch (error) {
    console.error('Error fetching simulation:', error);
    return NextResponse.json(
      { error: 'Failed to fetch simulation' },
      { status: 500 }
    );
  }
}

// DELETE /api/simulations/[id] - Delete a simulation
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication - return 401 if not authenticated
    const { error, user } = await requireAuth();
    if (error) return error;

    const userId = user!.id;
    const { id } = await params;
    const simulationId = parseInt(id, 10);

    if (isNaN(simulationId)) {
      return NextResponse.json(
        { error: 'Invalid simulation ID' },
        { status: 400 }
      );
    }

    // Verify the simulation belongs to the user before deleting
    const existingSimulation = await db
      .select()
      .from(simulations)
      .where(and(eq(simulations.id, simulationId), eq(simulations.userId, userId)))
      .limit(1);

    if (existingSimulation.length === 0) {
      return NextResponse.json(
        { error: 'Simulation not found' },
        { status: 404 }
      );
    }

    // Delete the simulation (cascade delete will remove daily results)
    await db
      .delete(simulations)
      .where(eq(simulations.id, simulationId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting simulation:', error);
    return NextResponse.json(
      { error: 'Failed to delete simulation' },
      { status: 500 }
    );
  }
}
