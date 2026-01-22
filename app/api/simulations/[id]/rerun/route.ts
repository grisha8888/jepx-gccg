import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { simulations, batteryAssets, strategies } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth-utils';

// POST /api/simulations/[id]/rerun - Re-run a simulation with the same parameters
export async function POST(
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

    // Get the original simulation
    const originalSimulation = await db
      .select({
        id: simulations.id,
        name: simulations.name,
        batteryAssetId: simulations.batteryAssetId,
        strategyId: simulations.strategyId,
        startDate: simulations.startDate,
        endDate: simulations.endDate,
        userId: simulations.userId,
      })
      .from(simulations)
      .where(and(eq(simulations.id, simulationId), eq(simulations.userId, userId)))
      .limit(1);

    if (originalSimulation.length === 0) {
      return NextResponse.json(
        { error: 'Simulation not found' },
        { status: 404 }
      );
    }

    const sim = originalSimulation[0];

    // Verify the asset and strategy still exist
    const assetExists = await db
      .select()
      .from(batteryAssets)
      .where(and(eq(batteryAssets.id, sim.batteryAssetId), eq(batteryAssets.userId, userId)))
      .limit(1);

    if (assetExists.length === 0) {
      return NextResponse.json(
        { error: 'Battery asset not found. It may have been deleted.' },
        { status: 404 }
      );
    }

    const strategyExists = await db
      .select()
      .from(strategies)
      .where(and(eq(strategies.id, sim.strategyId), eq(strategies.userId, userId)))
      .limit(1);

    if (strategyExists.length === 0) {
      return NextResponse.json(
        { error: 'Strategy not found. It may have been deleted.' },
        { status: 404 }
      );
    }

    // Create a new simulation with the same parameters
    // Add "(Re-run)" suffix to distinguish from original
    const rerunName = sim.name.includes('(Re-run)')
      ? sim.name
      : `${sim.name} (Re-run)`;

    const [newSimulation] = await db
      .insert(simulations)
      .values({
        userId: userId,
        name: rerunName,
        batteryAssetId: sim.batteryAssetId,
        strategyId: sim.strategyId,
        startDate: sim.startDate,
        endDate: sim.endDate,
        status: 'pending',
        totalRevenue: '0',
        totalCost: '0',
        netPnl: '0',
        totalCycles: '0',
        avgDailyPnl: '0',
        resultSummary: null,
        aiExplanation: null,
        createdAt: new Date(),
        completedAt: null,
      })
      .returning();

    // Trigger the simulation run asynchronously
    // In a real implementation, this would queue the job or trigger a background process
    // For now, we'll return immediately and the simulation can be run by polling or via the main simulation endpoint

    return NextResponse.json({
      success: true,
      simulation: newSimulation,
      message: 'Simulation re-created successfully. You can view it in the simulations list.',
    });
  } catch (error) {
    console.error('Error re-running simulation:', error);
    return NextResponse.json(
      { error: 'Failed to re-run simulation' },
      { status: 500 }
    );
  }
}
