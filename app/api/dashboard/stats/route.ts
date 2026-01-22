import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { spotPrices, simulations } from '@/lib/db/schema';
import { desc, eq, gte, lte, and, sql, max, min, avg } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth-utils';

// Helper function to get the correct price column reference
function getPriceColumnRef(region: string) {
  const regionLower = region.toLowerCase();
  switch (regionLower) {
    case 'hokkaido': return spotPrices.hokkaidoPrice;
    case 'tohoku': return spotPrices.tohokuPrice;
    case 'tokyo': return spotPrices.tokyoPrice;
    case 'chuubu': return spotPrices.chuubuPrice;
    case 'hokuriku': return spotPrices.hokurikuPrice;
    case 'kansai': return spotPrices.kansaiPrice;
    case 'chuugoku': return spotPrices.chuugokuPrice;
    case 'shikoku': return spotPrices.shikokuPrice;
    case 'system': return spotPrices.systemPrice;
    case 'kyushu':
    default:
      return spotPrices.kyushuPrice;
  }
}

// Helper to get price column name for raw SQL
function getPriceColumnName(region: string): string {
  const regionLower = region.toLowerCase();
  const regionMap: Record<string, string> = {
    hokkaido: 'hokkaido_price',
    tohoku: 'tohoku_price',
    tokyo: 'tokyo_price',
    chuubu: 'chuubu_price',
    hokuriku: 'hokuriku_price',
    kansai: 'kansai_price',
    chuugoku: 'chuugoku_price',
    shikoku: 'shikoku_price',
    kyushu: 'kyushu_price',
    system: 'system_price',
  };
  return regionMap[regionLower] || 'kyushu_price';
}

// GET /api/dashboard/stats - Get KPI stats for dashboard
export async function GET(request: NextRequest) {
  try {
    // Check authentication - return 401 if not authenticated
    const { error, user } = await requireAuth();
    if (error) return error;

    const userId = user!.id;

    const searchParams = request.nextUrl.searchParams;
    const region = searchParams.get('region') || 'kyushu';
    const priceColumnRef = getPriceColumnRef(region);
    const priceColumnName = getPriceColumnName(region);

    // Get date ranges
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];

    // Initialize stats with defaults
    let todaySpread: number | null = null;
    let todaySpreadChange: number | null = null;
    let avgSpread30d: number | null = null;
    let avgDailyPnl: number | null = null;
    let bestSimulationRoi: number | null = null;
    let bestSimulationName: string | null = null;
    let totalSimulations = 0;
    let dataAvailable = false;

    try {
      // Calculate today's spread (max - min price for the day)
      const todayPrices = await db
        .select({
          maxPrice: max(priceColumnRef),
          minPrice: min(priceColumnRef),
        })
        .from(spotPrices)
        .where(eq(spotPrices.date, todayStr));

      if (todayPrices[0]?.maxPrice !== null && todayPrices[0]?.minPrice !== null) {
        const maxP = parseFloat(String(todayPrices[0].maxPrice));
        const minP = parseFloat(String(todayPrices[0].minPrice));
        todaySpread = maxP - minP;
        dataAvailable = true;
      }

      // Calculate yesterday's spread for comparison
      const yesterdayPrices = await db
        .select({
          maxPrice: max(priceColumnRef),
          minPrice: min(priceColumnRef),
        })
        .from(spotPrices)
        .where(eq(spotPrices.date, yesterdayStr));

      if (yesterdayPrices[0]?.maxPrice !== null && yesterdayPrices[0]?.minPrice !== null && todaySpread !== null) {
        const maxP = parseFloat(String(yesterdayPrices[0].maxPrice));
        const minP = parseFloat(String(yesterdayPrices[0].minPrice));
        const yesterdaySpread = maxP - minP;
        if (yesterdaySpread > 0) {
          todaySpreadChange = ((todaySpread - yesterdaySpread) / yesterdaySpread) * 100;
        }
      }

      // Calculate 30-day average spread using raw SQL for proper aggregation
      const avgSpreadResult = await db.execute(sql`
        WITH daily_spreads AS (
          SELECT
            date,
            MAX(${sql.identifier(priceColumnName)}) - MIN(${sql.identifier(priceColumnName)}) as spread
          FROM spot_prices
          WHERE date >= ${thirtyDaysAgoStr} AND date <= ${todayStr}
          GROUP BY date
        )
        SELECT AVG(spread) as avg_spread FROM daily_spreads
      `);

      const rows = avgSpreadResult as unknown as Array<{ avg_spread: string | null }>;
      if (rows?.[0]?.avg_spread) {
        avgSpread30d = parseFloat(String(rows[0].avg_spread));
        dataAvailable = true;
      }
    } catch (priceError) {
      console.error('Error fetching price data:', priceError);
      // Continue with null values for price-related stats
    }

    try {
      // Get simulation stats for the user
      const userSimulations = await db
        .select({
          id: simulations.id,
          name: simulations.name,
          avgDailyPnl: simulations.avgDailyPnl,
          netPnl: simulations.netPnl,
          totalRevenue: simulations.totalRevenue,
          startDate: simulations.startDate,
          endDate: simulations.endDate,
        })
        .from(simulations)
        .where(and(
          eq(simulations.userId, userId),
          eq(simulations.status, 'completed')
        ));

      totalSimulations = userSimulations.length;

      if (userSimulations.length > 0) {
        // Calculate average daily P&L across all simulations
        const totalAvgDailyPnl = userSimulations.reduce((sum, sim) => {
          return sum + (sim.avgDailyPnl ? parseFloat(String(sim.avgDailyPnl)) : 0);
        }, 0);
        avgDailyPnl = totalAvgDailyPnl / userSimulations.length;

        // Find best simulation by ROI (netPnl / totalRevenue * 100)
        let bestRoi = -Infinity;
        for (const sim of userSimulations) {
          if (sim.netPnl && sim.totalRevenue) {
            const netPnl = parseFloat(String(sim.netPnl));
            const totalRevenue = parseFloat(String(sim.totalRevenue));
            if (totalRevenue > 0) {
              const roi = (netPnl / totalRevenue) * 100;
              if (roi > bestRoi) {
                bestRoi = roi;
                bestSimulationRoi = roi;
                bestSimulationName = sim.name;
              }
            }
          }
        }
      }
    } catch (simError) {
      console.error('Error fetching simulation data:', simError);
      // Continue with null values for simulation-related stats
    }

    return NextResponse.json({
      todaySpread,
      todaySpreadChange,
      avgSpread30d,
      avgDailyPnl,
      bestSimulationRoi,
      bestSimulationName,
      totalSimulations,
      dataAvailable,
      region,
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard stats' },
      { status: 500 }
    );
  }
}
