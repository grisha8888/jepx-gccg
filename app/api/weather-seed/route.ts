import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { weather } from '@/lib/db/schema';

export async function POST() {
  try {
    // Generate test data for the last 30 days
    const testData = [];
    const today = new Date();

    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      // Generate realistic temperatures for each city
      testData.push({
        date: dateStr,
        sapporoTmax: String((5 + Math.random() * 10).toFixed(2)),
        sapporoTmin: String((-2 + Math.random() * 5).toFixed(2)),
        sendaiTmax: String((10 + Math.random() * 10).toFixed(2)),
        sendaiTmin: String((2 + Math.random() * 6).toFixed(2)),
        tokyoTmax: String((15 + Math.random() * 10).toFixed(2)),
        tokyoTmin: String((8 + Math.random() * 6).toFixed(2)),
        nagoyaTmax: String((14 + Math.random() * 10).toFixed(2)),
        nagoyaTmin: String((7 + Math.random() * 6).toFixed(2)),
        kanazawaTmax: String((13 + Math.random() * 10).toFixed(2)),
        kanazawaTmin: String((6 + Math.random() * 6).toFixed(2)),
        osakaTmax: String((16 + Math.random() * 10).toFixed(2)),
        osakaTmin: String((9 + Math.random() * 6).toFixed(2)),
        hiroshimaTmax: String((17 + Math.random() * 10).toFixed(2)),
        hiroshimaTmin: String((10 + Math.random() * 6).toFixed(2)),
        matsuyamaTmax: String((18 + Math.random() * 10).toFixed(2)),
        matsuyamaTmin: String((11 + Math.random() * 6).toFixed(2)),
        fukuokaTmax: String((19 + Math.random() * 10).toFixed(2)),
        fukuokaTmin: String((12 + Math.random() * 6).toFixed(2)),
      });
    }

    // Insert data with onConflictDoNothing to avoid duplicates
    await db.insert(weather).values(testData).onConflictDoNothing();

    return NextResponse.json({
      success: true,
      message: `Successfully added ${testData.length} days of test weather data`,
    });
  } catch (error) {
    console.error('Error seeding weather data:', error);
    return NextResponse.json(
      { error: 'Failed to seed weather data', details: String(error) },
      { status: 500 }
    );
  }
}
