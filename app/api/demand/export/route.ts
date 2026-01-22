import { NextRequest, NextResponse } from 'next/server';
import { db, demand } from '@/lib/db';
import { and, gte, lte } from 'drizzle-orm';

// All valid EPCO regions
const VALID_REGIONS = [
  'hokkaido', 'tohoku', 'tokyo', 'chuubu',
  'hokuriku', 'kansai', 'chuugoku', 'shikoku', 'kyushu'
];

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const regionsParam = searchParams.get('regions') || 'kyushu';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // Parse and validate regions
    const selectedRegions = regionsParam
      .split(',')
      .map(r => r.trim().toLowerCase())
      .filter(r => VALID_REGIONS.includes(r));

    if (selectedRegions.length === 0) {
      return NextResponse.json(
        {
          error: 'Invalid regions',
          message: `At least one valid region required. Valid regions: ${VALID_REGIONS.join(', ')}`
        },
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

    // Select the requested regions
    const regionColumns = selectedRegions.map(region => {
      switch (region) {
        case 'hokkaido': return demand.hokkaido;
        case 'tohoku': return demand.tohoku;
        case 'tokyo': return demand.tokyo;
        case 'chuubu': return demand.chuubu;
        case 'hokuriku': return demand.hokuriku;
        case 'kansai': return demand.kansai;
        case 'chuugoku': return demand.chuugoku;
        case 'shikoku': return demand.shikoku;
        case 'kyushu': return demand.kyushu;
        default: return null;
      }
    }).filter(col => col !== null);

    // Fetch demand data
    const data = await db
      .select({
        datetime: demand.datetime,
        date: demand.date,
        hour: demand.hour,
        ...regionColumns.reduce((acc, col, idx) => {
          acc[selectedRegions[idx]] = col;
          return acc;
        }, {} as Record<string, any>)
      })
      .from(demand)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(demand.datetime);

    // Generate CSV
    const headers = ['DateTime', 'Date', 'Hour', ...selectedRegions.map(r => r.charAt(0).toUpperCase() + r.slice(1) + ' (MW)')];
    const rows = data.map((row) => {
      // Format datetime
      const datetimeStr = row.datetime instanceof Date
        ? row.datetime.toISOString()
        : new Date(row.datetime).toISOString();

      // Format date as YYYY-MM-DD
      let dateStr = '';
      if (row.date) {
        const dateObj = typeof row.date === 'string' ? new Date(row.date) : row.date;
        dateStr = dateObj.toISOString().split('T')[0];
      }

      // Build row with region values
      const regionValues = selectedRegions.map(region => {
        const value = (row as any)[region];
        return value !== null && value !== undefined ? value.toString() : '';
      });

      return [datetimeStr, dateStr, row.hour, ...regionValues].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');

    // Set headers for CSV download
    const regionsSlug = selectedRegions.join('-');
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="demand-data-${regionsSlug}-${startDate || 'all'}-${endDate || 'all'}.csv"`,
      },
    });
  } catch (error) {
    console.error('Error exporting demand data:', error);
    return NextResponse.json(
      {
        error: 'Failed to export demand data',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
