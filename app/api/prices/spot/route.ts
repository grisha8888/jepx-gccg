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
    const resolution = searchParams.get('resolution') || 'daily'; // 'daily' or '30min'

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

    if (resolution === '30min') {
      // Return all 30-minute periods
      const data = await db
        .select({
          id: spotPrices.id,
          datetime: spotPrices.datetime,
          date: spotPrices.date,
          periodId: spotPrices.periodId,
          price: priceColumnRef,
          volume: spotPrices.contractedVolume,
        })
        .from(spotPrices)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(spotPrices.datetime);

      return NextResponse.json({
        data: data.map(row => ({
          ...row,
          price: row.price ? parseFloat(row.price) : null,
        })),
        region,
        resolution,
        count: data.length,
      });
    } else {
      // Aggregate to daily averages
      const data = await db
        .select({
          date: spotPrices.date,
          avgPrice: sql<string>`ROUND(AVG(${priceColumnRef})::numeric, 2)`,
          minPrice: sql<string>`MIN(${priceColumnRef})`,
          maxPrice: sql<string>`MAX(${priceColumnRef})`,
          totalVolume: sql<number>`SUM(${spotPrices.contractedVolume})`,
        })
        .from(spotPrices)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .groupBy(spotPrices.date)
        .orderBy(spotPrices.date);

      return NextResponse.json({
        data: data.map(row => ({
          date: row.date,
          avgPrice: row.avgPrice ? parseFloat(row.avgPrice) : null,
          minPrice: row.minPrice ? parseFloat(row.minPrice) : null,
          maxPrice: row.maxPrice ? parseFloat(row.maxPrice) : null,
          totalVolume: row.totalVolume,
        })),
        region,
        resolution,
        count: data.length,
      });
    }
  } catch (err) {
    console.error('Error fetching spot prices:', err);

    // For price data, return empty array instead of 500 to allow UI to show empty state
    // This handles database unavailability, connection issues, etc. gracefully
    return NextResponse.json({
      data: [],
      region: request.nextUrl.searchParams.get('region') || 'kyushu',
      resolution: request.nextUrl.searchParams.get('resolution') || 'daily',
      count: 0,
      warning: 'Could not fetch price data - database may be unavailable',
    });
  }
}
