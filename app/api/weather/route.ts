import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { weather } from '@/lib/db/schema';
import { gte, lte, and } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const cities = searchParams.get('cities'); // comma-separated city names

    // Build the base query
    let query = db.select().from(weather);

    // Apply date filters if provided
    const conditions = [];
    if (startDate) {
      conditions.push(gte(weather.date, startDate));
    }
    if (endDate) {
      conditions.push(lte(weather.date, endDate));
    }

    if (conditions.length > 0) {
      query = query.select().from(weather).where(and(...conditions));
    }

    const weatherData = await query.orderBy(weather.date);

    // If no cities specified, return all data
    // If cities specified, filter to only those cities
    let filteredData = weatherData;
    if (cities) {
      const cityList = cities.split(',');
      const cityFieldMap: Record<string, string> = {
        sapporo: 'sapporo',
        sendai: 'sendai',
        tokyo: 'tokyo',
        nagoya: 'nagoya',
        kanazawa: 'kanazawa',
        osaka: 'osaka',
        hiroshima: 'hiroshima',
        matsuyama: 'matsuyama',
        fukuoka: 'fukuoka',
      };

      filteredData = weatherData.map((row) => {
        const filteredRow: any = {
          date: row.date,
        };
        cityList.forEach((city) => {
          const cityKey = cityFieldMap[city.toLowerCase()];
          if (cityKey) {
            filteredRow[`${cityKey}Tmax`] = row[`${cityKey}Tmax` as keyof typeof row];
            filteredRow[`${cityKey}Tmin`] = row[`${cityKey}Tmin` as keyof typeof row];
          }
        });
        return filteredRow;
      });
    }

    return NextResponse.json(filteredData);
  } catch (error) {
    console.error('Error fetching weather data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch weather data' },
      { status: 500 }
    );
  }
}
