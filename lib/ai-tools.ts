import { db } from '@/lib/db';
import { spotPrices } from '@/lib/db/schema';
import { desc, sql, and, gte, lte, eq } from 'drizzle-orm';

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
      conditions.push(gte(spotPrices.date, start));
    }

    if (endDate) {
      const end = new Date(endDate);
      if (isNaN(end.getTime())) {
        return { success: false, error: `Invalid endDate: ${endDate}` };
      }
      conditions.push(lte(spotPrices.date, end));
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
      startDate: results[results.length - 1]?.date.toISOString().split('T')[0],
      endDate: results[0]?.date.toISOString().split('T')[0],
    };

    // Format data for AI response - convert all decimal strings to numbers
    const data: SpotPriceData[] = results.map(r => ({
      date: r.date.toISOString().split('T')[0],
      datetime: r.datetime.toISOString(),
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
