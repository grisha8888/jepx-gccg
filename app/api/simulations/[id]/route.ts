import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { simulations, batteryAssets, strategies, simulationDailyResults } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth-utils';

// GET /api/simulations/[id] - Get a single simulation with results (or export as CSV)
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
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format'); // Check if CSV export is requested

    // DEBUG: Log userId for security testing
    console.log('[SECURITY DEBUG] /api/simulations/[id] - userId:', userId, 'simulationId:', simulationId);
    console.log('[SECURITY DEBUG] /api/simulations/[id] - headers:', Object.fromEntries(request.headers.entries()));

    if (isNaN(simulationId)) {
      return NextResponse.json(
        { error: 'Invalid simulation ID' },
        { status: 400 }
      );
    }

    // First check if simulation exists at all
    const simulationExists = await db
      .select({ userId: simulations.userId })
      .from(simulations)
      .where(eq(simulations.id, simulationId))
      .limit(1);

    if (simulationExists.length === 0) {
      return NextResponse.json(
        { error: 'Simulation not found' },
        { status: 404 }
      );
    }

    // Check if user owns this simulation
    if (simulationExists[0].userId !== userId) {
      return NextResponse.json(
        { error: 'You do not have permission to access this simulation' },
        { status: 403 }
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
      .where(eq(simulations.id, simulationId))
      .limit(1);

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

    // If format=csv, return CSV export
    if (format === 'csv') {
      return generateCsvExport(simulationResult[0], dailyResults);
    }

    return NextResponse.json({ simulation });
  } catch (error) {
    console.error('Error fetching simulation:', error);
    return NextResponse.json(
      { error: 'Failed to fetch simulation' },
      { status: 500 }
    );
  }
}

// Helper function to safely format decimal values
function formatDecimal(value: string | number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined) return '0.00';
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(num)) return '0.00';
  return num.toFixed(decimals);
}

// Helper function to generate CSV export
function generateCsvExport(simulation: any, dailyResults: any[]) {
  const csvRows: string[] = [];

  // Add header with simulation info
  csvRows.push(`Simulation Export: ${simulation.name}`);
  csvRows.push(`Simulation ID: ${simulation.id}`);
  csvRows.push(`Date Range: ${simulation.startDate} to ${simulation.endDate}`);
  csvRows.push(`Status: ${simulation.status}`);
  csvRows.push(`Total Revenue: ¥${formatDecimal(simulation.totalRevenue)}`);
  csvRows.push(`Total Cost: ¥${formatDecimal(simulation.totalCost)}`);
  csvRows.push(`Net P&L: ¥${formatDecimal(simulation.netPnl)}`);
  csvRows.push(`Total Cycles: ${formatDecimal(simulation.totalCycles)}`);
  csvRows.push(`Average Daily P&L: ¥${formatDecimal(simulation.avgDailyPnl)}`);
  csvRows.push(''); // Empty line
  csvRows.push('Daily Results');

  // Add CSV header for daily results
  csvRows.push(
    'Date,Charge Revenue (¥),Discharge Revenue (¥),Degradation Cost (¥),Net P&L (¥),Cycles Used,Avg Charge Price (¥/kWh),Avg Discharge Price (¥/kWh),Peak Spread (¥/kWh)'
  );

  // Add daily result rows
  for (const day of dailyResults) {
    const row = [
      day.date,
      formatDecimal(day.chargeRevenue),
      formatDecimal(day.dischargeRevenue),
      formatDecimal(day.degradationCost),
      formatDecimal(day.netPnl),
      formatDecimal(day.cyclesUsed),
      formatDecimal(day.avgChargePrice),
      formatDecimal(day.avgDischargePrice),
      formatDecimal(day.peakSpread),
    ];
    csvRows.push(row.join(','));
  }

  // Add summary
  csvRows.push(''); // Empty line
  csvRows.push(`Total Days,${dailyResults.length}`);
  csvRows.push(`Export Date,${new Date().toISOString()}`);

  const csvContent = csvRows.join('\n');

  // Sanitize filename
  const sanitizedName = simulation.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `simulation-${simulation.id}-${sanitizedName}.csv`;

  // Return CSV file with appropriate headers
  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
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

    // First check if simulation exists at all
    const existingSimulation = await db
      .select({ userId: simulations.userId })
      .from(simulations)
      .where(eq(simulations.id, simulationId))
      .limit(1);

    if (existingSimulation.length === 0) {
      return NextResponse.json(
        { error: 'Simulation not found' },
        { status: 404 }
      );
    }

    // Check if user owns this simulation
    if (existingSimulation[0].userId !== userId) {
      return NextResponse.json(
        { error: 'You do not have permission to delete this simulation' },
        { status: 403 }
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
