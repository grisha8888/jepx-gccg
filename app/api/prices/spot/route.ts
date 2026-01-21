import { NextRequest, NextResponse } from 'next/server';
import { db, spotPrices } from '@/lib/db';
import { and, gte, lte, sql } from 'drizzle-orm';

// Map region keys to database column names
const regionColumnMap: Record<string, keyof typeof spotPrices> = {
  system: 'systemPrice',
  hokkaido: 'hokkaidoPrice',
  tohoku: 'tohokuPrice',
  tokyo: 'tokyoPrice',
  chuubu: 'chuubuPrice',
  hokuriku: 'hokurikuPrice',
  kansai: 'kansaiPrice',
  chuugoku: 'chuugokuPrice',
  shikoku: 'shikokuPrice',
  kyushu: 'kyushuPrice',
};

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const region = searchParams.get('region') || 'kyushu';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const resolution = searchParams.get('resolution') || 'daily'; // 'daily' or '30min'

    // Validate region
    if (!regionColumnMap[region]) {
      return NextResponse.json(
        { error: 'Invalid region', message: `Region must be one of: ${Object.keys(regionColumnMap).join(', ')}` },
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

    const priceColumn = regionColumnMap[region];

    if (resolution === '30min') {
      // Return all 30-minute periods
      const data = await db
        .select({
          id: spotPrices.id,
          datetime: spotPrices.datetime,
          date: spotPrices.date,
          periodId: spotPrices.periodId,
          price: spotPrices[priceColumn],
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
      const priceColumnName = priceColumn.toString().replace(/([A-Z])/g, '_$1').toLowerCase();

      const data = await db
        .select({
          date: spotPrices.date,
          avgPrice: sql<string>`ROUND(AVG(${spotPrices[priceColumn]})::numeric, 2)`,
          minPrice: sql<string>`MIN(${spotPrices[priceColumn]})`,
          maxPrice: sql<string>`MAX(${spotPrices[priceColumn]})`,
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
