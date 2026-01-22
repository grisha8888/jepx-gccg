import { NextRequest, NextResponse } from 'next/server';
import { db, spotPrices } from '@/lib/db';
import { and, gte, lte, sql } from 'drizzle-orm';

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

const validRegions = ['system', 'hokkaido', 'tohoku', 'tokyo', 'chuubu', 'hokuriku', 'kansai', 'chuugoku', 'shikoku', 'kyushu'];

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const region = searchParams.get('region') || 'kyushu';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const resolution = searchParams.get('resolution') || 'daily';

    // Validate region
    if (!validRegions.includes(region)) {
      return NextResponse.json(
        { error: 'Invalid region', message: `Region must be one of: ${validRegions.join(', ')}` },
        { status: 400 }
      );
    }

    // Build conditions
    const conditions = [];
    if (startDate) {
      conditions.push(gte(spotPrices.date, startDate));
    }
    if (endDate) {
      conditions.push(lte(spotPrices.date, endDate));
    }

    const priceColumnRef = getPriceColumnRef(region);

    let csv: string;

    if (resolution === '30min') {
      // Return all 30-minute periods
      const data = await db
        .select({
          datetime: spotPrices.datetime,
          date: spotPrices.date,
          periodId: spotPrices.periodId,
          price: priceColumnRef,
          volume: spotPrices.contractedVolume,
        })
        .from(spotPrices)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(spotPrices.datetime);

      // Generate CSV for 30-minute data
      const headers = ['DateTime', 'Date', 'Period', 'Price (JPY/kWh)', 'Volume (MWh)'];
      const rows = data.map((row) => {
        const price = row.price ? parseFloat(row.price).toFixed(2) : '';
        const volume = row.volume ? row.volume.toString() : '';
        // Format datetime - Drizzle returns Date objects or strings
        const datetimeStr = row.datetime instanceof Date
          ? row.datetime.toISOString()
          : new Date(row.datetime).toISOString();
        // Format date as YYYY-MM-DD
        let dateStr = '';
        if (row.date) {
          const dateObj = typeof row.date === 'string' ? new Date(row.date) : row.date;
          dateStr = dateObj.toISOString().split('T')[0];
        }
        return [
          datetimeStr,
          dateStr,
          row.periodId,
          price,
          volume,
        ].join(',');
      });

      csv = [headers.join(','), ...rows].join('\n');
    } else {
      // Aggregate to daily averages
      const data = await db
        .select({
          date: spotPrices.date,
          avgPrice: sql<string>`ROUND(AVG(${priceColumnRef})::numeric, 2)`,
          minPrice: sql<string>`MIN(${priceColumnRef})`,
          maxPrice: sql<string>`MAX(${priceColumnRef})`,
          totalVolume: sql<string>`SUM(${spotPrices.contractedVolume})::text`,
        })
        .from(spotPrices)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .groupBy(spotPrices.date)
        .orderBy(spotPrices.date);

      // Generate CSV for daily data
      const headers = ['Date', 'Avg Price (JPY/kWh)', 'Min Price (JPY/kWh)', 'Max Price (JPY/kWh)', 'Volume (MWh)'];
      const rows = data.map((row) => {
        // Format date as YYYY-MM-DD - Drizzle returns Date objects
        let dateStr = '';
        if (row.date) {
          const dateObj = typeof row.date === 'string' ? new Date(row.date) : row.date;
          dateStr = dateObj.toISOString().split('T')[0];
        }
        return [
          dateStr,
          row.avgPrice || '',
          row.minPrice || '',
          row.maxPrice || '',
          row.totalVolume || '',
        ].join(',');
      });

      csv = [headers.join(','), ...rows].join('\n');
    }

    // Set headers for CSV download
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="spot-prices-${region}-${startDate || 'all'}-${endDate || 'all'}.csv"`,
      },
    });
  } catch (error) {
    console.error('Error exporting price data:', error);
    return NextResponse.json(
      { error: 'Failed to export price data', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
