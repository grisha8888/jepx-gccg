import { db } from '@/lib/db';
import { spotPrices, simulations, simulationDailyResults, batteryAssets, strategies } from '@/lib/db/schema';
import { desc, asc, sql, and, gte, lte, eq, inArray } from 'drizzle-orm';

/**
 * Helper function to get the price column for a given region
 * This provides type-safe access to dynamic price columns
 */
function getPriceColumn(region: string): any {
  const columns: Record<string, any> = {
    system: spotPrices.systemPrice,
    hokkaido: spotPrices.hokkaidoPrice,
    tohoku: spotPrices.tohokuPrice,
    tokyo: spotPrices.tokyoPrice,
    chuubu: spotPrices.chuubuPrice,
    hokuriku: spotPrices.hokurikuPrice,
    kansai: spotPrices.kansaiPrice,
    chuugoku: spotPrices.chuugokuPrice,
    shikoku: spotPrices.shikokuPrice,
    kyushu: spotPrices.kyushuPrice,
  };
  return columns[region];
}

/**
 * AI Tool: Get Spot Prices
 *
 * This tool allows the AI to query historical JEPX spot prices
 * to answer user questions about pricing data.
 */

export interface GetSpotPricesParams {
  region?: 'system' | 'hokkaido' | 'tohoku' | 'tokyo' | 'chuubu' | 'hokuriku' | 'kansai' | 'chuugoku' | 'shikoku' | 'kyushu';
  startDate?: string; // ISO date string (YYYY-MM-DD)
  endDate?: string;   // ISO date string (YYYY-MM-DD)
  limit?: number;     // Maximum number of records to return
}

export interface SpotPriceData {
  date: string;
  datetime: string;
  systemPrice?: number;
  hokkaidoPrice?: number;
  tohokuPrice?: number;
  tokyoPrice?: number;
  chuubuPrice?: number;
  hokurikuPrice?: number;
  kansaiPrice?: number;
  chuugokuPrice?: number;
  shikokuPrice?: number;
  kyushuPrice?: number;
}

/**
 * Get spot prices from the database with filtering options
 */
export async function getSpotPrices(params: GetSpotPricesParams = {}): Promise<{
  success: boolean;
  data?: SpotPriceData[];
  error?: string;
  summary?: {
    region: string;
    count: number;
    min?: number;
    max?: number;
    avg?: number;
    startDate?: string;
    endDate?: string;
  };
}> {
  try {
    const {
      region = 'kyushu', // Default to Kyushu
      startDate,
      endDate,
      limit = 100, // Default limit to prevent huge responses
    } = params;

    console.log('getSpotPrices called with:', { region, startDate, endDate, limit });

    // Validate region
    const validRegions = ['system', 'hokkaido', 'tohoku', 'tokyo', 'chuubu', 'hokuriku', 'kansai', 'chuugoku', 'shikoku', 'kyushu'];
    if (!validRegions.includes(region)) {
      return {
        success: false,
        error: `Invalid region: ${region}. Valid regions are: ${validRegions.join(', ')}`,
      };
    }

    // Build query conditions
    const conditions = [];

    if (startDate) {
      const start = new Date(startDate);
      if (isNaN(start.getTime())) {
        return { success: false, error: `Invalid startDate: ${startDate}` };
      }
      conditions.push(gte(spotPrices.date, startDate));
    }

    if (endDate) {
      const end = new Date(endDate);
      if (isNaN(end.getTime())) {
        return { success: false, error: `Invalid endDate: ${endDate}` };
      }
      conditions.push(lte(spotPrices.date, endDate));
    }

    // Build the WHERE clause
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Query the database
    const query = db
      .select({
        date: spotPrices.date,
        datetime: spotPrices.datetime,
        systemPrice: spotPrices.systemPrice,
        hokkaidoPrice: spotPrices.hokkaidoPrice,
        tohokuPrice: spotPrices.tohokuPrice,
        tokyoPrice: spotPrices.tokyoPrice,
        chuubuPrice: spotPrices.chuubuPrice,
        hokurikuPrice: spotPrices.hokurikuPrice,
        kansaiPrice: spotPrices.kansaiPrice,
        chuugokuPrice: spotPrices.chuugokuPrice,
        shikokuPrice: spotPrices.shikokuPrice,
        kyushuPrice: spotPrices.kyushuPrice,
      })
      .from(spotPrices)
      .where(whereClause)
      .orderBy(desc(spotPrices.date))
      .limit(limit);

    const results = await query;

    if (results.length === 0) {
      return {
        success: true,
        data: [],
        error: 'No price data found for the specified criteria',
      };
    }

    // Get the price column for the selected region
    // Note: Database returns decimals as strings, so we need to convert them
    const priceColumnKey = `${region}Price` as keyof typeof results[0];
    const prices = results
      .map(r => {
        const val = r[priceColumnKey];
        return val !== null && val !== undefined ? Number(val) : undefined;
      })
      .filter((p): p is number => p !== undefined);

    // Calculate summary statistics
    const summary = {
      region,
      count: results.length,
      min: prices.length > 0 ? Math.min(...prices) : undefined,
      max: prices.length > 0 ? Math.max(...prices) : undefined,
      avg: prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : undefined,
      startDate: results[results.length - 1]?.date,
      endDate: results[0]?.date,
    };

    // Format data for AI response - convert all decimal strings to numbers
    const data: SpotPriceData[] = results.map(r => ({
      date: r.date,
      datetime: r.datetime instanceof Date ? r.datetime.toISOString() : new Date(r.datetime).toISOString(),
      systemPrice: r.systemPrice ? Number(r.systemPrice) : undefined,
      hokkaidoPrice: r.hokkaidoPrice ? Number(r.hokkaidoPrice) : undefined,
      tohokuPrice: r.tohokuPrice ? Number(r.tohokuPrice) : undefined,
      tokyoPrice: r.tokyoPrice ? Number(r.tokyoPrice) : undefined,
      chuubuPrice: r.chuubuPrice ? Number(r.chuubuPrice) : undefined,
      hokurikuPrice: r.hokurikuPrice ? Number(r.hokurikuPrice) : undefined,
      kansaiPrice: r.kansaiPrice ? Number(r.kansaiPrice) : undefined,
      chuugokuPrice: r.chuugokuPrice ? Number(r.chuugokuPrice) : undefined,
      shikokuPrice: r.shikokuPrice ? Number(r.shikokuPrice) : undefined,
      kyushuPrice: r.kyushuPrice ? Number(r.kyushuPrice) : undefined,
    }));

    return {
      success: true,
      data,
      summary,
    };
  } catch (error) {
    console.error('Error in getSpotPrices:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Tool definition for AI SDK function calling
 */
export const getSpotPricesTool = {
  type: 'function',
  function: {
    name: 'get_spot_prices',
    description: 'Get historical JEPX spot prices for analysis. Use this when users ask about prices, price trends, or specific date ranges.',
    parameters: {
      type: 'object',
      properties: {
        region: {
          type: 'string',
          enum: ['system', 'hokkaido', 'tohoku', 'tokyo', 'chuubu', 'hokuriku', 'kansai', 'chuugoku', 'shikoku', 'kyushu'],
          description: 'EPCO region to get prices for. Default is kyushu.',
        },
        startDate: {
          type: 'string',
          description: 'Start date in ISO format (YYYY-MM-DD). Optional - if not provided, returns most recent data.',
        },
        endDate: {
          type: 'string',
          description: 'End date in ISO format (YYYY-MM-DD). Optional.',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of records to return (default: 100, max: 500).',
        },
      },
    },
  },
};

/**
 * AI Tool: Find Similar Days
 *
 * This tool allows the AI to find days with similar price patterns
 * to a target date, useful for pattern matching and analysis.
 */

export interface FindSimilarDaysParams {
  targetDate?: string; // ISO date string (YYYY-MM-DD)
  region?: 'system' | 'hokkaido' | 'tohoku' | 'tokyo' | 'chuubu' | 'hokuriku' | 'kansai' | 'chuugoku' | 'shikoku' | 'kyushu';
  limit?: number; // Maximum number of similar days to return
  tolerance?: number; // Price difference tolerance (default: 5 JPY)
}

export interface SimilarDay {
  date: string;
  avgPrice: number;
  minPrice: number;
  maxPrice: number;
  spread: number;
  similarityScore: number; // 0-100, higher is more similar
}

/**
 * Find days with similar price patterns to the target date
 */
export async function findSimilarDays(params: FindSimilarDaysParams = {}): Promise<{
  success: boolean;
  similarDays?: SimilarDay[];
  targetDate?: string;
  targetDayStats?: {
    avgPrice: number;
    minPrice: number;
    maxPrice: number;
    spread: number;
  };
  error?: string;
}> {
  try {
    const {
      targetDate,
      region = 'kyushu',
      limit = 5,
      tolerance = 5, // 5 JPY tolerance for price similarity
    } = params;

    console.log('findSimilarDays called with:', { targetDate, region, limit, tolerance });

    // Validate region
    const validRegions = ['system', 'hokkaido', 'tohoku', 'tokyo', 'chuubu', 'hokuriku', 'kansai', 'chuugoku', 'shikoku', 'kyushu'];
    if (!validRegions.includes(region)) {
      return {
        success: false,
        error: `Invalid region: ${region}. Valid regions are: ${validRegions.join(', ')}`,
      };
    }

    // If no target date provided, use the most recent date with data
    let actualTargetDate: string;
    if (!targetDate) {
      const recentData = await db
        .select({ date: spotPrices.date })
        .from(spotPrices)
        .orderBy(desc(spotPrices.date))
        .limit(1);

      if (recentData.length === 0) {
        return { success: false, error: 'No price data found in database' };
      }
      actualTargetDate = recentData[0].date;
    } else {
      actualTargetDate = targetDate;
    }

    // Get target day's price data
    const priceColumn = getPriceColumn(region);
    if (!priceColumn) {
      return {
        success: false,
        error: `Invalid region column: ${region}`,
      };
    }

    const targetDayData = await db
      .select({
        date: spotPrices.date,
        price: priceColumn,
      })
      .from(spotPrices)
      .where(eq(spotPrices.date, actualTargetDate))
      .limit(1);

    if (targetDayData.length === 0) {
      return {
        success: false,
        error: `No data found for target date: ${actualTargetDate}`,
      };
    }

    const targetPrice = targetDayData[0].price ? Number(targetDayData[0].price) : null;
    if (targetPrice === null) {
      return {
        success: false,
        error: `No ${region} price data available for target date: ${actualTargetDate}`,
      };
    }

    // Get all other days with prices (excluding target date)
    const allPrices = await db
      .select({
        date: spotPrices.date,
        price: priceColumn,
      })
      .from(spotPrices)
      .where(sql`${spotPrices.date} != ${actualTargetDate}`)
      .orderBy(desc(spotPrices.date))
      .limit(500); // Scan up to 500 recent days

    // Calculate similarity scores
    const similarDays: SimilarDay[] = allPrices
      .map((day) => {
        const price = day.price ? Number(day.price) : null;
        if (price === null) return null;

        // Simple similarity score based on price difference
        // Lower difference = higher similarity score
        const priceDiff = Math.abs(price - targetPrice);
        let score = 100 - (priceDiff / tolerance) * 100;
        score = Math.max(0, Math.min(100, score)); // Clamp between 0-100

        return {
          date: day.date,
          avgPrice: price,
          minPrice: price, // For daily data, avg = min = max
          maxPrice: price,
          spread: 0,
          similarityScore: Math.round(score * 100) / 100,
        };
      })
      .filter((day): day is SimilarDay => day !== null && day.similarityScore > 0)
      .sort((a, b) => b.similarityScore - a.similarityScore)
      .slice(0, limit);

    return {
      success: true,
      similarDays,
      targetDate: actualTargetDate,
      targetDayStats: {
        avgPrice: targetPrice,
        minPrice: targetPrice,
        maxPrice: targetPrice,
        spread: 0,
      },
    };
  } catch (error) {
    console.error('Error in findSimilarDays:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Helper function to format similar days data for natural language responses
 */
export function formatSimilarDaysForAI(
  similarDays: SimilarDay[],
  targetDate: string,
  targetStats: { avgPrice: number; minPrice: number; maxPrice: number; spread: number }
): string {
  if (similarDays.length === 0) {
    return `No similar days found to ${targetDate}.`;
  }

  const lines: string[] = [];

  lines.push(`**Days with Similar Price Patterns to ${targetDate}**:`);
  lines.push(`- Target Day Price: ¥${targetStats.avgPrice.toFixed(2)}`);
  lines.push(`- Similarity Criteria: Price difference within tolerance`);

  similarDays.forEach((day, i) => {
    const priceDiff = Math.abs(day.avgPrice - targetStats.avgPrice);
    lines.push(
      `\n${i + 1}. **${day.date}** (Score: ${day.similarityScore}%)\n` +
      `   - Price: ¥${day.avgPrice.toFixed(2)}\n` +
      `   - Difference: ¥${priceDiff.toFixed(2)} from target`
    );
  });

  return lines.join('\n');
}

/**
 * Helper function to format price data for natural language responses
 */
export function formatPriceDataForAI(data: SpotPriceData[], summary: any, region: string): string {
  if (data.length === 0) {
    return 'No price data found.';
  }

  const lines: string[] = [];

  // Summary line
  lines.push(`**Price Summary for ${region.toUpperCase()}**:`);
  lines.push(`- **Records**: ${summary.count} days`);
  lines.push(`- **Date Range**: ${summary.startDate} to ${summary.endDate}`);

  if (summary.min !== undefined && summary.max !== undefined && summary.avg !== undefined) {
    lines.push(`- **Price Range**: ¥${summary.min.toFixed(2)} - ¥${summary.max.toFixed(2)}`);
    lines.push(`- **Average**: ¥${summary.avg.toFixed(2)}`);
    lines.push(`- **Spread**: ¥${(summary.max - summary.min).toFixed(2)}`);
  }

  // Recent prices (last 5 days)
  lines.push(`\n**Recent Prices** (last 5 days):`);
  const recentPrices = data.slice(0, 5);
  recentPrices.forEach((d, i) => {
    const price = d[`${region}Price` as keyof SpotPriceData] as number | undefined;
    if (price !== undefined) {
      lines.push(`${i + 1}. ${d.date}: ¥${price.toFixed(2)}`);
    }
  });

  return lines.join('\n');
}

/**
 * AI Tool: Calculate Arbitrage Opportunities
 *
 * This tool allows the AI to calculate arbitrage opportunities for battery storage
 * based on price spreads, charge/discharge periods, and battery specifications.
 */

export interface CalculateArbitrageParams {
  date?: string; // ISO date string (YYYY-MM-DD)
  region?: 'system' | 'hokkaido' | 'tohoku' | 'tokyo' | 'chuubu' | 'hokuriku' | 'kansai' | 'chuugoku' | 'shikoku' | 'kyushu';
  batteryCapacityMwh?: number; // Battery energy capacity in MWh
  powerCapacityMw?: number; // Battery power capacity in MW
  efficiency?: number; // Round-trip efficiency (0-1)
  chargePeriodStart?: number; // Charge start period (1-48)
  chargePeriodEnd?: number; // Charge end period (1-48)
  dischargePeriodStart?: number; // Discharge start period (1-48)
  dischargePeriodEnd?: number; // Discharge end period (1-48)
}

export interface ArbitrageOpportunity {
  date: string;
  region: string;
  minPrice: number;
  maxPrice: number;
  spread: number;
  bestChargePeriod: number;
  bestChargeTime: string;
  bestDischargePeriod: number;
  bestDischargeTime: string;
  theoreticalProfitPerCycle: number; // JPY per MWh of battery capacity
  theoreticalProfitPerDay: number; // JPY for full battery capacity
  cyclesPossible: number;
  totalPotentialProfit: number; // JPY
}

/**
 * Calculate arbitrage opportunities for a specific date and region
 */
export async function calculateArbitrage(params: CalculateArbitrageParams = {}): Promise<{
  success: boolean;
  opportunity?: ArbitrageOpportunity;
  error?: string;
}> {
  try {
    const {
      date,
      region = 'kyushu',
      batteryCapacityMwh = 1, // Default 1 MWh
      powerCapacityMw = 1, // Default 1 MW
      efficiency = 0.9, // Default 90% efficiency
      chargePeriodStart = 1,
      chargePeriodEnd = 24,
      dischargePeriodStart = 25,
      dischargePeriodEnd = 48,
    } = params;

    console.log('calculateArbitrage called with:', {
      date,
      region,
      batteryCapacityMwh,
      powerCapacityMw,
      efficiency,
      chargePeriodStart,
      chargePeriodEnd,
      dischargePeriodStart,
      dischargePeriodEnd,
    });

    // Validate region
    const validRegions = ['system', 'hokkaido', 'tohoku', 'tokyo', 'chuubu', 'hokuriku', 'kansai', 'chuugoku', 'shikoku', 'kyushu'];
    if (!validRegions.includes(region)) {
      return {
        success: false,
        error: `Invalid region: ${region}. Valid regions are: ${validRegions.join(', ')}`,
      };
    }

    // If no date provided, use the most recent date with data
    let actualDate: string;
    if (!date) {
      const recentData = await db
        .select({ date: spotPrices.date })
        .from(spotPrices)
        .orderBy(desc(spotPrices.date))
        .limit(1);

      if (recentData.length === 0) {
        return { success: false, error: 'No price data found in database' };
      }
      actualDate = recentData[0].date;
    } else {
      actualDate = date;
    }

    // Get the price column for this region
    const priceColumn = getPriceColumn(region);
    if (!priceColumn) {
      return {
        success: false,
        error: `Invalid region column: ${region}`,
      };
    }

    // Get all 48 period prices for the target date
    const dayPrices = await db
      .select({
        periodId: spotPrices.periodId,
        price: priceColumn,
      })
      .from(spotPrices)
      .where(eq(spotPrices.date, actualDate))
      .orderBy(asc(spotPrices.periodId));

    if (dayPrices.length === 0) {
      return {
        success: false,
        error: `No price data found for date: ${actualDate}`,
      };
    }

    // Filter and find best charge period (minimum price)
    const chargePeriods = dayPrices.filter(
      p => p.periodId >= chargePeriodStart && p.periodId <= chargePeriodEnd
    );

    // Filter and find best discharge period (maximum price)
    const dischargePeriods = dayPrices.filter(
      p => p.periodId >= dischargePeriodStart && p.periodId <= dischargePeriodEnd
    );

    if (chargePeriods.length === 0 || dischargePeriods.length === 0) {
      return {
        success: false,
        error: `No price data available for the specified charge/discharge periods`,
      };
    }

    // Find minimum price in charge window
    const bestChargePeriodData = chargePeriods.reduce((min, p) =>
      p.price !== null && (min.price === null || p.price < min.price) ? p : min
    );

    // Find maximum price in discharge window
    const bestDischargePeriodData = dischargePeriods.reduce((max, p) =>
      p.price !== null && (max.price === null || p.price > max.price) ? p : max
    );

    const minPrice = bestChargePeriodData.price !== null ? Number(bestChargePeriodData.price) : 0;
    const maxPrice = bestDischargePeriodData.price !== null ? Number(bestDischargePeriodData.price) : 0;
    const spread = maxPrice - minPrice;

    // Calculate theoretical profit
    // Energy per period at full power (30 min = 0.5 hours)
    const energyPerPeriodMwh = powerCapacityMw * 0.5;

    // Profit = discharge revenue - charge cost - efficiency losses
    // Account for round-trip efficiency
    const effectiveEnergy = energyPerPeriodMwh * efficiency;
    const profitPerCycle = (maxPrice * effectiveEnergy) - (minPrice * energyPerPeriodMwh);

    // Calculate cycles possible per day based on energy capacity
    // One full cycle uses the full battery capacity
    const cyclesPerFullCharge = batteryCapacityMwh / energyPerPeriodMwh;
    const cyclesPossible = Math.min(
      Math.floor(cyclesPerFullCharge / 2), // Need equal charge and discharge
      Math.floor((chargePeriodEnd - chargePeriodStart + 1) / energyPerPeriodMwh), // Limited by charge window
      Math.floor((dischargePeriodEnd - dischargePeriodStart + 1) / energyPerPeriodMwh) // Limited by discharge window
    );

    const theoreticalProfitPerCycle = profitPerCycle * 1000; // Convert to JPY (MWh to kWh)
    const theoreticalProfitPerDay = theoreticalProfitPerCycle * cyclesPossible;

    // Format period times for display
    const formatPeriodTime = (periodId: number): string => {
      const hour = Math.floor((periodId - 1) / 2);
      const minute = (periodId - 1) % 2 === 0 ? 0 : 30;
      return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    };

    const opportunity: ArbitrageOpportunity = {
      date: actualDate,
      region,
      minPrice,
      maxPrice,
      spread,
      bestChargePeriod: bestChargePeriodData.periodId,
      bestChargeTime: formatPeriodTime(bestChargePeriodData.periodId),
      bestDischargePeriod: bestDischargePeriodData.periodId,
      bestDischargeTime: formatPeriodTime(bestDischargePeriodData.periodId),
      theoreticalProfitPerCycle,
      theoreticalProfitPerDay,
      cyclesPossible,
      totalPotentialProfit: theoreticalProfitPerDay,
    };

    return {
      success: true,
      opportunity,
    };
  } catch (error) {
    console.error('Error in calculateArbitrage:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Helper function to format arbitrage opportunity for natural language responses
 */
export function formatArbitrageForAI(opp: ArbitrageOpportunity): string {
  const lines: string[] = [];

  lines.push(`**Arbitrage Opportunity for ${opp.date}** (${opp.region.toUpperCase()} region)`);
  lines.push('');
  lines.push('**Price Analysis:**');
  lines.push(`- **Minimum Price**: ¥${opp.minPrice.toFixed(2)}/kWh (Period ${opp.bestChargePeriod} at ${opp.bestChargeTime})`);
  lines.push(`- **Maximum Price**: ¥${opp.maxPrice.toFixed(2)}/kWh (Period ${opp.bestDischargePeriod} at ${opp.bestDischargeTime})`);
  lines.push(`- **Spread**: ¥${opp.spread.toFixed(2)}/kWh`);
  lines.push('');
  lines.push('**Profit Potential:**');
  lines.push(`- **Theoretical Profit per Cycle**: ¥${opp.theoreticalProfitPerCycle.toLocaleString()}`);
  lines.push(`- **Cycles Possible per Day**: ${opp.cyclesPossible}`);
  lines.push(`- **Total Potential Profit**: ¥${opp.theoreticalProfitPerDay.toLocaleString()}`);
  lines.push('');
  lines.push('**Recommended Strategy:**');
  lines.push(`1. **Charge** during period ${opp.bestChargePeriod} (${opp.bestChargeTime}) at ¥${opp.minPrice.toFixed(2)}/kWh`);
  lines.push(`2. **Discharge** during period ${opp.bestDischargePeriod} (${opp.bestDischargeTime}) at ¥${opp.maxPrice.toFixed(2)}/kWh`);
  lines.push('');
  lines.push('*Note: Actual profits may vary based on battery efficiency, degradation costs, and market conditions.*');

  return lines.join('\n');
}

/**
 * AI Tool: Get Simulation Results
 *
 * This tool allows the AI to retrieve and analyze simulation results
 * to answer user questions about backtest performance.
 */

export interface GetSimulationResultsParams {
  simulationId?: number; // Specific simulation ID
  userId?: string; // User ID to filter simulations
  limit?: number; // Maximum number of simulations to return
}

export interface SimulationResultData {
  id: number;
  name: string;
  status: string;
  startDate: string;
  endDate: string;
  totalRevenue?: number;
  totalCost?: number;
  netPnl?: number;
  totalCycles?: number;
  avgDailyPnl?: number;
  batteryAssetName?: string;
  strategyName?: string;
  completedAt?: string;
}

export interface SimulationDailyData {
  date: string;
  chargeRevenue?: number;
  dischargeRevenue?: number;
  degradationCost?: number;
  netPnl?: number;
  cyclesUsed?: number;
  avgChargePrice?: number;
  avgDischargePrice?: number;
  peakSpread?: number;
}

/**
 * Get simulation results from the database
 */
export async function getSimulationResults(params: GetSimulationResultsParams = {}): Promise<{
  success: boolean;
  simulations?: SimulationResultData[];
  dailyResults?: Record<number, SimulationDailyData[]>;
  error?: string;
  summary?: {
    count: number;
    totalRevenue?: number;
    totalCost?: number;
    totalNetPnl?: number;
    avgNetPnl?: number;
  };
}> {
  try {
    const {
      simulationId,
      userId = 'dev-test-user-001', // Default to dev user
      limit = 5,
    } = params;

    // Ensure limit is a valid integer
    const queryLimit = Math.min(Math.max(1, Math.floor(Number(limit) || 5)), 100);

    console.log('getSimulationResults called with:', { simulationId, userId, limit: queryLimit });

    // Build query conditions - ensure userId is a string
    const userIdStr = String(userId);
    const conditions = [eq(simulations.userId, userIdStr)];

    if (simulationId) {
      conditions.push(eq(simulations.id, Number(simulationId)));
    }

    const whereClause = and(...conditions);

    // Query simulations with related asset and strategy names
    const results = await db
      .select({
        id: simulations.id,
        name: simulations.name,
        status: simulations.status,
        startDate: simulations.startDate,
        endDate: simulations.endDate,
        totalRevenue: simulations.totalRevenue,
        totalCost: simulations.totalCost,
        netPnl: simulations.netPnl,
        totalCycles: simulations.totalCycles,
        avgDailyPnl: simulations.avgDailyPnl,
        completedAt: simulations.completedAt,
        batteryAssetName: batteryAssets.name,
        strategyName: strategies.name,
      })
      .from(simulations)
      .leftJoin(batteryAssets, eq(simulations.batteryAssetId, batteryAssets.id))
      .leftJoin(strategies, eq(simulations.strategyId, strategies.id))
      .where(whereClause)
      .orderBy(desc(simulations.createdAt))
      .limit(simulationId ? 1 : queryLimit);

    if (results.length === 0) {
      return {
        success: true,
        simulations: [],
        dailyResults: {},
        error: simulationId
          ? `No simulation found with ID ${simulationId}`
          : 'No simulations found for this user',
      };
    }

    // Format simulation data - convert decimal strings to numbers
    const formattedSims: SimulationResultData[] = results.map((r) => ({
      id: r.id,
      name: r.name,
      status: r.status,
      startDate: r.startDate,
      endDate: r.endDate,
      totalRevenue: r.totalRevenue !== null ? Number(r.totalRevenue) : undefined,
      totalCost: r.totalCost !== null ? Number(r.totalCost) : undefined,
      netPnl: r.netPnl !== null ? Number(r.netPnl) : undefined,
      totalCycles: r.totalCycles !== null ? Number(r.totalCycles) : undefined,
      avgDailyPnl: r.avgDailyPnl !== null ? Number(r.avgDailyPnl) : undefined,
      completedAt: r.completedAt ? r.completedAt.toISOString() : undefined,
      batteryAssetName: r.batteryAssetName || undefined,
      strategyName: r.strategyName || undefined,
    }));

    // Get daily results for all simulations
    const simIds = formattedSims.map((s) => s.id);
    const dailyData = simIds.length > 0
      ? await db
          .select()
          .from(simulationDailyResults)
          .where(inArray(simulationDailyResults.simulationId, simIds))
          .orderBy(desc(simulationDailyResults.date))
      : [];

    // Format daily results - convert decimal strings to numbers
    const dailyResultsMap: Record<number, SimulationDailyData[]> = {};
    dailyData.forEach((d) => {
      if (!dailyResultsMap[d.simulationId]) {
        dailyResultsMap[d.simulationId] = [];
      }
      dailyResultsMap[d.simulationId].push({
        date: d.date,
        chargeRevenue: d.chargeRevenue !== null ? Number(d.chargeRevenue) : undefined,
        dischargeRevenue: d.dischargeRevenue !== null ? Number(d.dischargeRevenue) : undefined,
        degradationCost: d.degradationCost !== null ? Number(d.degradationCost) : undefined,
        netPnl: d.netPnl !== null ? Number(d.netPnl) : undefined,
        cyclesUsed: d.cyclesUsed !== null ? Number(d.cyclesUsed) : undefined,
        avgChargePrice: d.avgChargePrice !== null ? Number(d.avgChargePrice) : undefined,
        avgDischargePrice: d.avgDischargePrice !== null ? Number(d.avgDischargePrice) : undefined,
        peakSpread: d.peakSpread !== null ? Number(d.peakSpread) : undefined,
      });
    });

    // Calculate summary statistics
    const completedSims = formattedSims.filter((s) => s.status === 'completed' && s.netPnl !== undefined);
    const summary = {
      count: formattedSims.length,
      totalRevenue: completedSims.reduce((sum, s) => sum + (s.totalRevenue || 0), 0),
      totalCost: completedSims.reduce((sum, s) => sum + (s.totalCost || 0), 0),
      totalNetPnl: completedSims.reduce((sum, s) => sum + (s.netPnl || 0), 0),
      avgNetPnl:
        completedSims.length > 0
          ? completedSims.reduce((sum, s) => sum + (s.netPnl || 0), 0) / completedSims.length
          : undefined,
    };

    return {
      success: true,
      simulations: formattedSims,
      dailyResults: dailyResultsMap,
      summary,
    };
  } catch (error) {
    console.error('Error in getSimulationResults:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Helper function to format simulation results for natural language responses
 */
export function formatSimulationResultsForAI(
  simulations: SimulationResultData[],
  dailyResults: Record<number, SimulationDailyData[]>,
  summary: any
): string {
  if (simulations.length === 0) {
    return 'No simulation results found.';
  }

  const lines: string[] = [];

  // Summary line
  lines.push(`**Simulation Results Summary**:`);
  lines.push(`- **Total Simulations**: ${summary.count}`);
  if (summary.totalNetPnl !== undefined) {
    lines.push(`- **Total P&L**: ¥${summary.totalNetPnl.toFixed(2).toLocaleString()}`);
    lines.push(`- **Average P&L per Simulation**: ¥${summary.avgNetPnl.toFixed(2).toLocaleString()}`);
  }

  // Individual simulation details
  lines.push(`\n**Simulation Details** (showing ${simulations.length} simulation${simulations.length > 1 ? 's' : ''}):`);

  simulations.forEach((sim, i) => {
    lines.push(`\n${i + 1}. **${sim.name}** (ID: ${sim.id})`);
    lines.push(`   - Status: ${sim.status}`);
    lines.push(`   - Period: ${sim.startDate} to ${sim.endDate}`);
    if (sim.batteryAssetName) {
      lines.push(`   - Battery Asset: ${sim.batteryAssetName}`);
    }
    if (sim.strategyName) {
      lines.push(`   - Strategy: ${sim.strategyName}`);
    }
    if (sim.netPnl !== undefined) {
      const pnl = sim.netPnl;
      const prefix = pnl >= 0 ? '+' : '';
      lines.push(`   - Net P&L: ${prefix}¥${pnl.toFixed(2).toLocaleString()}`);
    }
    if (sim.totalRevenue !== undefined) {
      lines.push(`   - Total Revenue: ¥${sim.totalRevenue.toFixed(2).toLocaleString()}`);
    }
    if (sim.totalCost !== undefined) {
      lines.push(`   - Total Cost: ¥${sim.totalCost.toFixed(2).toLocaleString()}`);
    }
    if (sim.totalCycles !== undefined) {
      lines.push(`   - Total Cycles: ${sim.totalCycles.toFixed(1)}`);
    }
    if (sim.avgDailyPnl !== undefined) {
      lines.push(`   - Avg Daily P&L: ¥${sim.avgDailyPnl.toFixed(2).toLocaleString()}`);
    }

    // Show recent daily results if available
    const simDailyResults = dailyResults[sim.id];
    if (simDailyResults && simDailyResults.length > 0) {
      const recentDays = simDailyResults.slice(0, 3);
      lines.push(`   - Recent Daily Performance (last 3 days):`);
      recentDays.forEach((day) => {
        const pnl = day.netPnl !== undefined ? day.netPnl : 0;
        const prefix = pnl >= 0 ? '+' : '';
        lines.push(
          `     • ${day.date}: ${prefix}¥${pnl.toFixed(2)} ` +
            `(Revenue: ¥${(day.dischargeRevenue || 0).toFixed(2)}, ` +
            `Cost: ¥${((day.chargeRevenue || 0) + (day.degradationCost || 0)).toFixed(2)}, ` +
            `Cycles: ${day.cyclesUsed || 0})`
        );
      });
    }
  });

  return lines.join('\n');
}

/**
 * Generate a fallback explanation for simulation results (without AI)
 *
 * This function creates a template-based analysis when AI API is not available.
 */
function generateFallbackExplanation(context: any): string {
  const { simulation, asset, strategy, bestDay, worstDay } = context;

  const isProfitable = simulation.netPnl > 0;
  const profitMargin = simulation.totalRevenue > 0
    ? ((simulation.netPnl / simulation.totalRevenue) * 100).toFixed(1)
    : '0.0';

  let explanation = `# Simulation Analysis: ${simulation.name}\n\n`;

  // Overall Performance
  explanation += `## Overall Performance\n\n`;
  explanation += `This simulation **${isProfitable ? 'was profitable' : 'resulted in a loss'}** with a net P&L of **¥${simulation.netPnl.toLocaleString()}** over ${simulation.daysSimulated} days.\n\n`;
  explanation += `- **Total Revenue**: ¥${simulation.totalRevenue.toLocaleString()}\n`;
  explanation += `- **Total Cost**: ¥${simulation.totalCost.toLocaleString()}\n`;
  explanation += `- **Profit Margin**: ${profitMargin}%\n`;
  explanation += `- **Average Daily P&L**: ¥${simulation.avgDailyPnl.toLocaleString()}\n`;
  explanation += `- **Total Cycles**: ${simulation.totalCycles.toFixed(1)} (${(simulation.totalCycles / simulation.daysSimulated).toFixed(1)} cycles/day)\n\n`;

  // Strategy Effectiveness
  explanation += `## Strategy Effectiveness\n\n`;
  explanation += `The **${strategy.name}** strategy (${strategy.type}) was used with:\n`;
  explanation += `- **Min Spread Threshold**: ¥${strategy.minSpreadThreshold}/kWh\n`;
  explanation += `- **Charge Window**: ${strategy.chargeWindow}\n`;
  explanation += `- **Discharge Window**: ${strategy.dischargeWindow}\n`;
  explanation += `- **Max Cycles/Day**: ${strategy.maxCyclesPerDay}\n\n`;
  explanation += `The simulation completed ${simulation.totalCycles.toFixed(1)} cycles, achieving **${((simulation.totalCycles / (simulation.daysSimulated * strategy.maxCyclesPerDay)) * 100).toFixed(0)}%** of the maximum possible cycles.\n\n`;

  // Asset Utilization
  explanation += `## Asset Utilization\n\n`;
  explanation += `**${asset.name}** specifications:\n`;
  explanation += `- **Power Capacity**: ${asset.powerCapacityMw} MW\n`;
  explanation += `- **Energy Capacity**: ${asset.energyCapacityMwh} MWh\n`;
  explanation += `- **Duration**: ${asset.durationHours} hours\n`;
  explanation += `- **Round-Trip Efficiency**: ${(asset.efficiency * 100).toFixed(1)}%\n`;
  explanation += `- **SOC Range**: ${asset.socRange}\n`;
  explanation += `- **Region**: ${asset.region}\n\n`;

  // Performance Analysis
  explanation += `## Performance Analysis\n\n`;
  explanation += `### Profitable vs Loss Days\n`;
  explanation += `- **Profitable Days**: ${simulation.profitableDays} (${((simulation.profitableDays / simulation.daysSimulated) * 100).toFixed(0)}%)\n`;
  explanation += `- **Loss Days**: ${simulation.lossDays} (${((simulation.lossDays / simulation.daysSimulated) * 100).toFixed(0)}%)\n`;
  explanation += `- **Average Peak Spread**: ¥${simulation.avgSpread.toFixed(2)}/kWh\n\n`;

  if (bestDay) {
    explanation += `### Best Day: ${bestDay.date}\n`;
    explanation += `- **P&L**: ¥${bestDay.pnl.toLocaleString()}\n`;
    explanation += `- **Peak Spread**: ¥${bestDay.spread.toFixed(2)}/kWh\n`;
    explanation += `- **Cycles Used**: ${bestDay.cycles}\n\n`;
  }

  if (worstDay) {
    explanation += `### Worst Day: ${worstDay.date}\n`;
    explanation += `- **P&L**: ¥${worstDay.pnl.toLocaleString()}\n`;
    explanation += `- **Peak Spread**: ¥${worstDay.spread.toFixed(2)}/kWh\n`;
    explanation += `- **Cycles Used**: ${worstDay.cycles}\n\n`;
  }

  // Key Insights
  explanation += `## Key Insights\n\n`;

  if (isProfitable) {
    explanation += `- **Profitability Driver**: The average spread of ¥${simulation.avgSpread.toFixed(2)}/kWh ${simulation.avgSpread > strategy.minSpreadThreshold ? 'exceeded' : 'met'} the minimum threshold of ¥${strategy.minSpreadThreshold}/kWh\n`;
    explanation += `- **Efficiency Impact**: The ${(asset.efficiency * 100).toFixed(1)}% round-trip efficiency reduced potential revenue by approximately ¥${(simulation.totalRevenue * (1 - asset.efficiency)).toLocaleString()}\n`;
  } else {
    explanation += `- **Loss Cause**: The simulation may have experienced spreads below the threshold or high charging costs\n`;
    explanation += `- **Efficiency Loss**: ${(1 - asset.efficiency) * 100}% of energy was lost to round-trip efficiency\n`;
  }

  const winRate = (simulation.profitableDays / simulation.daysSimulated) * 100;
  explanation += `- **Win Rate**: ${winRate.toFixed(0)}% of days were profitable\n\n`;

  // Recommendations
  explanation += `## Recommendations\n\n`;

  if (winRate < 70) {
    explanation += `- **Consider Adjusting Strategy**: The ${winRate.toFixed(0)}% win rate suggests the strategy parameters could be optimized\n`;
  }

  if (simulation.avgSpread < strategy.minSpreadThreshold * 1.5) {
    explanation += `- **Monitor Spread Conditions**: Current spreads are close to the minimum threshold. Consider increasing the threshold during low-volatility periods\n`;
  }

  const cycleUtilization = (simulation.totalCycles / (simulation.daysSimulated * strategy.maxCyclesPerDay)) * 100;
  if (cycleUtilization < 80) {
    explanation += `- **Increase Cycle Utilization**: Only ${cycleUtilization.toFixed(0)}% of possible cycles were used. Consider widening charge/discharge windows\n`;
  }

  if (!isProfitable) {
    explanation += `- **Review Asset Configuration**: The current efficiency and capacity may not be optimal for the market conditions\n`;
    explanation += `- **Consider Different Region**: ${asset.region} market conditions may not be ideal for arbitrage\n`;
  }

  explanation += `\n---\n\n`;
  explanation += `*Note: This analysis was generated automatically. Configure OPENROUTER_API_KEY for AI-powered insights with deeper pattern analysis and personalized recommendations.*`;

  return explanation;
}

/**
 * Generate AI-powered explanation for a simulation
 *
 * This function creates a comprehensive analysis of simulation results
 * including insights on performance, strategy effectiveness, and recommendations.
 */
export async function generateSimulationExplanation(
  simulationId: number,
  userId: string
): Promise<{ success: boolean; explanation?: string; error?: string }> {
  try {
    // Fetch simulation data
    const [simulation] = await db
      .select({
        id: simulations.id,
        name: simulations.name,
        status: simulations.status,
        startDate: simulations.startDate,
        endDate: simulations.endDate,
        totalRevenue: simulations.totalRevenue,
        totalCost: simulations.totalCost,
        netPnl: simulations.netPnl,
        totalCycles: simulations.totalCycles,
        avgDailyPnl: simulations.avgDailyPnl,
        resultSummary: simulations.resultSummary,
        batteryAssetId: simulations.batteryAssetId,
        strategyId: simulations.strategyId,
      })
      .from(simulations)
      .where(and(eq(simulations.id, simulationId), eq(simulations.userId, userId)))
      .limit(1);

    if (!simulation) {
      return { success: false, error: 'Simulation not found' };
    }

    if (simulation.status !== 'completed') {
      return { success: false, error: 'Simulation must be completed to generate explanation' };
    }

    // Fetch asset details
    const [asset] = await db
      .select({
        name: batteryAssets.name,
        epcoRegion: batteryAssets.epcoRegion,
        powerCapacityMw: batteryAssets.powerCapacityMw,
        energyCapacityMwh: batteryAssets.energyCapacityMwh,
        durationHours: batteryAssets.durationHours,
        roundTripEfficiency: batteryAssets.roundTripEfficiency,
        minSoc: batteryAssets.minSoc,
        maxSoc: batteryAssets.maxSoc,
      })
      .from(batteryAssets)
      .where(eq(batteryAssets.id, simulation.batteryAssetId))
      .limit(1);

    if (!asset) {
      return { success: false, error: 'Battery asset not found' };
    }

    // Fetch strategy details
    const [strategy] = await db
      .select({
        name: strategies.name,
        description: strategies.description,
        strategyType: strategies.strategyType,
        minSpreadThreshold: strategies.minSpreadThreshold,
        chargeStartPeriod: strategies.chargeStartPeriod,
        chargeEndPeriod: strategies.chargeEndPeriod,
        dischargeStartPeriod: strategies.dischargeStartPeriod,
        dischargeEndPeriod: strategies.dischargeEndPeriod,
        maxCyclesPerDay: strategies.maxCyclesPerDay,
      })
      .from(strategies)
      .where(eq(strategies.id, simulation.strategyId))
      .limit(1);

    if (!strategy) {
      return { success: false, error: 'Strategy not found' };
    }

    // Fetch daily results
    const dailyResults = await db
      .select()
      .from(simulationDailyResults)
      .where(eq(simulationDailyResults.simulationId, simulationId))
      .orderBy(asc(simulationDailyResults.date));

    // Parse numeric values
    const netPnl = parseFloat(simulation.netPnl?.toString() || '0');
    const totalRevenue = parseFloat(simulation.totalRevenue?.toString() || '0');
    const totalCost = parseFloat(simulation.totalCost?.toString() || '0');
    const avgDailyPnl = parseFloat(simulation.avgDailyPnl?.toString() || '0');
    const totalCycles = parseFloat(simulation.totalCycles?.toString() || '0');

    // Calculate additional metrics
    const profitableDays = dailyResults.filter((d) => parseFloat(d.netPnl?.toString() || '0') > 0).length;
    const lossDays = dailyResults.filter((d) => parseFloat(d.netPnl?.toString() || '0') < 0).length;
    const avgSpread =
      dailyResults.length > 0
        ? dailyResults.reduce((sum, d) => sum + parseFloat(d.peakSpread?.toString() || '0'), 0) /
          dailyResults.length
        : 0;

    // Find best and worst days
    const bestDay = dailyResults.reduce((best, day) => {
      const pnl = parseFloat(day.netPnl?.toString() || '0');
      const bestPnl = parseFloat(best.netPnl?.toString() || '0');
      return pnl > bestPnl ? day : best;
    }, dailyResults[0]);

    const worstDay = dailyResults.reduce((worst, day) => {
      const pnl = parseFloat(day.netPnl?.toString() || '0');
      const worstPnl = parseFloat(worst.netPnl?.toString() || '0');
      return pnl < worstPnl ? day : worst;
    }, dailyResults[0]);

    // Build context for AI
    const context = {
      simulation: {
        name: simulation.name,
        startDate: simulation.startDate,
        endDate: simulation.endDate,
        daysSimulated: dailyResults.length,
        netPnl,
        totalRevenue,
        totalCost,
        avgDailyPnl,
        totalCycles,
        profitableDays,
        lossDays,
        avgSpread,
      },
      asset: {
        name: asset.name,
        region: asset.epcoRegion,
        powerCapacityMw: parseFloat(asset.powerCapacityMw?.toString() || '0'),
        energyCapacityMwh: parseFloat(asset.energyCapacityMwh?.toString() || '0'),
        durationHours: parseFloat(asset.durationHours?.toString() || '0'),
        efficiency: parseFloat(asset.roundTripEfficiency?.toString() || '0'),
        socRange: `${(parseFloat(asset.minSoc?.toString() || '0') * 100).toFixed(0)}% - ${(parseFloat(asset.maxSoc?.toString() || '0') * 100).toFixed(0)}%`,
      },
      strategy: {
        name: strategy.name,
        type: strategy.strategyType,
        minSpreadThreshold: parseFloat(strategy.minSpreadThreshold?.toString() || '0'),
        chargeWindow: `Periods ${strategy.chargeStartPeriod}-${strategy.chargeEndPeriod}`,
        dischargeWindow: `Periods ${strategy.dischargeStartPeriod}-${strategy.dischargeEndPeriod}`,
        maxCyclesPerDay: strategy.maxCyclesPerDay,
      },
      bestDay: bestDay
        ? {
            date: bestDay.date,
            pnl: parseFloat(bestDay.netPnl?.toString() || '0'),
            spread: parseFloat(bestDay.peakSpread?.toString() || '0'),
            cycles: parseFloat(bestDay.cyclesUsed?.toString() || '0'),
          }
        : null,
      worstDay: worstDay
        ? {
            date: worstDay.date,
            pnl: parseFloat(worstDay.netPnl?.toString() || '0'),
            spread: parseFloat(worstDay.peakSpread?.toString() || '0'),
            cycles: parseFloat(worstDay.cyclesUsed?.toString() || '0'),
          }
        : null,
    };

    // Check if OpenRouter API key is available
    const hasApiKey = process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY.trim() !== '';

    if (!hasApiKey) {
      // Fallback: Generate a simple template-based explanation without AI
      const explanation = generateFallbackExplanation(context);
      return { success: true, explanation };
    }

    // Import OpenAI for generating explanation
    const { openrouter } = await import('@/lib/ai');

    // Create prompt for AI
    const prompt = `Analyze this JEPX BESS arbitrage simulation and provide a comprehensive explanation:

## Simulation Context
${JSON.stringify(context, null, 2)}

## Instructions
Provide a clear, insightful analysis that covers:

1. **Overall Performance**: Summary of profitability and key metrics
2. **Strategy Effectiveness**: How well the strategy performed based on the configuration
3. **Asset Utilization**: Battery usage patterns and cycle efficiency
4. **Key Insights**: What drove profitability or losses (price spreads, efficiency, etc.)
5. **Recommendations**: Specific suggestions to improve performance

Format the response with markdown, using headings, bullet points, and emphasis for readability.
Be specific with numbers and provide actionable insights.
Keep the analysis concise but comprehensive (aim for 300-500 words).`;

    // Generate explanation using AI
    const response = await openrouter.chat.completions.create({
      model: process.env.OPENROUTER_MODEL || 'anthropic/claude-3.5-sonnet',
      messages: [
        {
          role: 'system',
          content:
            'You are an expert energy trading analyst specializing in JEPX (Japan Electric Power Exchange) battery arbitrage. Provide clear, data-driven insights with specific numbers and actionable recommendations.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 1500,
    });

    const explanation = response.choices[0]?.message?.content || 'Unable to generate explanation';

    return { success: true, explanation };
  } catch (error) {
    console.error('Error generating simulation explanation:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}
