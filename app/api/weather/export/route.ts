import { NextRequest, NextResponse } from 'next/server';
import { db, weather } from '@/lib/db';
import { and, gte, lte } from 'drizzle-orm';

// All valid cities
const VALID_CITIES = [
  'sapporo', 'sendai', 'tokyo', 'nagoya', 'kanazawa',
  'osaka', 'hiroshima', 'matsuyama', 'fukuoka'
];

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const citiesParam = searchParams.get('cities') || 'fukuoka';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // Parse and validate cities
    const selectedCities = citiesParam
      .split(',')
      .map(c => c.trim().toLowerCase())
      .filter(c => VALID_CITIES.includes(c));

    if (selectedCities.length === 0) {
      return NextResponse.json(
        {
          error: 'Invalid cities',
          message: `At least one valid city required. Valid cities: ${VALID_CITIES.join(', ')}`
        },
        { status: 400 }
      );
    }

    // Build conditions
    const conditions = [];
    if (startDate) {
      conditions.push(gte(weather.date, startDate));
    }
    if (endDate) {
      conditions.push(lte(weather.date, endDate));
    }

    // Fetch weather data
    const data = await db
      .select({
        date: weather.date,
        ...selectedCities.reduce((acc, city) => {
          acc[`${city}Tmax`] = weather[`${city}Tmax` as keyof typeof weather._.columns];
          acc[`${city}Tmin`] = weather[`${city}Tmin` as keyof typeof weather._.columns];
          return acc;
        }, {} as Record<string, any>)
      })
      .from(weather)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(weather.date);

    // Generate CSV
    const headers = [
      'Date',
      ...selectedCities.flatMap(city => [
        `${city.charAt(0).toUpperCase() + city.slice(1)} Max Temp (°C)`,
        `${city.charAt(0).toUpperCase() + city.slice(1)} Min Temp (°C)`
      ])
    ];

    const rows = data.map((row) => {
      // Format date as YYYY-MM-DD
      let dateStr = '';
      if (row.date) {
        const dateObj = typeof row.date === 'string' ? new Date(row.date) : row.date;
        dateStr = dateObj.toISOString().split('T')[0];
      }

      // Build row with city values
      const cityValues = selectedCities.flatMap(city => {
        const tmax = (row as any)[`${city}Tmax`];
        const tmin = (row as any)[`${city}Tmin`];
        return [
          tmax !== null && tmax !== undefined ? tmax.toString() : '',
          tmin !== null && tmin !== undefined ? tmin.toString() : ''
        ];
      });

      return [dateStr, ...cityValues].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');

    // Set headers for CSV download
    const citiesSlug = selectedCities.join('-');
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="weather-data-${citiesSlug}-${startDate || 'all'}-${endDate || 'all'}.csv"`,
      },
    });
  } catch (error) {
    console.error('Error exporting weather data:', error);
    return NextResponse.json(
      {
        error: 'Failed to export weather data',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
