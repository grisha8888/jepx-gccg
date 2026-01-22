import { db } from '@/lib/db';
import { spotPrices } from '@/lib/db/schema';
import { desc, sql, and, gte, lte, eq } from 'drizzle-orm';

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
