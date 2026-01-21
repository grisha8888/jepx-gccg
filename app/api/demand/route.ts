import { NextRequest, NextResponse } from 'next/server';
import { db, demand } from '@/lib/db';
import { and, gte, lte } from 'drizzle-orm';

// Valid region keys
const VALID_REGIONS = ['hokkaido', 'tohoku', 'tokyo', 'chuubu', 'hokuriku', 'kansai', 'chuugoku', 'shikoku', 'kyushu'] as const;
type RegionKey = typeof VALID_REGIONS[number];

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const regionsParam = searchParams.get('regions') || 'kyushu';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // Parse regions (comma-separated)
    const regions = regionsParam.split(',').filter((r): r is RegionKey =>
      VALID_REGIONS.includes(r as RegionKey)
    );

    if (regions.length === 0) {
      return NextResponse.json(
        { error: 'Invalid regions', message: `Regions must be one or more of: ${VALID_REGIONS.join(', ')}` },
        { status: 400 }
      );
    }

    // Build conditions
    const conditions = [];
    if (startDate) {
      conditions.push(gte(demand.date, startDate));
    }
    if (endDate) {
      conditions.push(lte(demand.date, endDate));
    }

    // Fetch hourly demand data
    const data = await db
      .select({
        id: demand.id,
        datetime: demand.datetime,
        date: demand.date,
        hour: demand.hour,
        hokkaido: demand.hokkaido,
        tohoku: demand.tohoku,
        tokyo: demand.tokyo,
        chuubu: demand.chuubu,
        hokuriku: demand.hokuriku,
        kansai: demand.kansai,
        chuugoku: demand.chuugoku,
        shikoku: demand.shikoku,
        kyushu: demand.kyushu,
      })
      .from(demand)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(demand.datetime);

    // Filter to only requested regions and calculate stats
    const filteredData = data.map(row => {
      const regionValues: Record<string, number | null> = {};
      regions.forEach(region => {
        regionValues[region] = row[region];
      });
      return {
        datetime: row.datetime,
        date: row.date,
        hour: row.hour,
        ...regionValues,
      };
    });

    // Calculate statistics for the selected regions
    let peakDemand: number | null = null;
    let minDemand: number | null = null;
    let totalDemand = 0;
    let demandCount = 0;
    let peakHour: number | null = null;
    const hourlyTotals: Record<number, { sum: number; count: number }> = {};

    data.forEach(row => {
      regions.forEach(region => {
        const value = row[region];
        if (value !== null) {
          if (peakDemand === null || value > peakDemand) {
            peakDemand = value;
            peakHour = row.hour;
          }
          if (minDemand === null || value < minDemand) {
            minDemand = value;
          }
          totalDemand += value;
          demandCount++;

          // Track hourly averages for daily profile
          if (!hourlyTotals[row.hour]) {
            hourlyTotals[row.hour] = { sum: 0, count: 0 };
          }
          hourlyTotals[row.hour].sum += value;
          hourlyTotals[row.hour].count++;
        }
      });
    });

    // Calculate average demand
    const avgDemand = demandCount > 0 ? totalDemand / demandCount : null;

    // Calculate hourly profile (average demand by hour)
    const hourlyProfile = Object.entries(hourlyTotals)
      .map(([hour, { sum, count }]) => ({
        hour: parseInt(hour),
        avgDemand: Math.round(sum / count),
      }))
      .sort((a, b) => a.hour - b.hour);

    return NextResponse.json({
      data: filteredData,
      regions,
      stats: {
        peakDemand,
        minDemand,
        avgDemand: avgDemand ? Math.round(avgDemand) : null,
        peakHour,
      },
      hourlyProfile,
      count: filteredData.length,
    });
  } catch (err) {
    console.error('Error fetching demand data:', err);

    // Return empty data on error to allow UI to show empty state gracefully
    return NextResponse.json({
      data: [],
      regions: (request.nextUrl.searchParams.get('regions') || 'kyushu').split(','),
      stats: {
        peakDemand: null,
        minDemand: null,
        avgDemand: null,
        peakHour: null,
      },
      hourlyProfile: [],
      count: 0,
      warning: 'Could not fetch demand data - database may be unavailable',
    });
  }
}
