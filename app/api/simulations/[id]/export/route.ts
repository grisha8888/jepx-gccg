import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { simulations, simulationDailyResults } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth-utils';

// GET /api/simulations/[id]/export - Export simulation results as CSV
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

    // Get simulation summary
    const simulationResult = await db
      .select({
        id: simulations.id,
        name: simulations.name,
        status: simulations.status,
        netPnl: simulations.netPnl,
        startDate: simulations.startDate,
        endDate: simulations.endDate,
        totalRevenue: simulations.totalRevenue,
        totalCost: simulations.totalCost,
        totalCycles: simulations.totalCycles,
        avgDailyPnl: simulations.avgDailyPnl,
      })
      .from(simulations)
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

    const simulation = simulationResult[0];

    // Generate CSV content
    const csvRows: string[] = [];

    // Add header with simulation info
    csvRows.push(`Simulation Export: ${simulation.name}`);
    csvRows.push(`Simulation ID: ${simulation.id}`);
    csvRows.push(`Date Range: ${simulation.startDate} to ${simulation.endDate}`);
    csvRows.push(`Status: ${simulation.status}`);
    csvRows.push(`Total Revenue: ¥${simulation.totalRevenue?.toFixed(2) || '0.00'}`);
    csvRows.push(`Total Cost: ¥${simulation.totalCost?.toFixed(2) || '0.00'}`);
    csvRows.push(`Net P&L: ¥${simulation.netPnl?.toFixed(2) || '0.00'}`);
    csvRows.push(`Total Cycles: ${simulation.totalCycles?.toFixed(2) || '0.00'}`);
    csvRows.push(`Average Daily P&L: ¥${simulation.avgDailyPnl?.toFixed(2) || '0.00'}`);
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
        day.chargeRevenue?.toFixed(2) || '0.00',
        day.dischargeRevenue?.toFixed(2) || '0.00',
        day.degradationCost?.toFixed(2) || '0.00',
        day.netPnl?.toFixed(2) || '0.00',
        day.cyclesUsed?.toFixed(2) || '0.00',
        day.avgChargePrice?.toFixed(2) || '0.00',
        day.avgDischargePrice?.toFixed(2) || '0.00',
        day.peakSpread?.toFixed(2) || '0.00',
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
    const filename = `simulation-${simulationId}-${sanitizedName}.csv`;

    // Return CSV file with appropriate headers
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('Error exporting simulation:', error);
    return NextResponse.json(
      { error: 'Failed to export simulation' },
      { status: 500 }
    );
  }
}
