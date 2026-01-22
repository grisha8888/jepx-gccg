import { calculateArbitrage, formatArbitrageForAI } from '@/lib/ai-tools';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    // Test the calculateArbitrage function directly
    const result = await calculateArbitrage({
      region: 'kyushu',
      batteryCapacityMwh: 1,
      powerCapacityMw: 1,
      efficiency: 0.9,
    });

    if (result.success && result.opportunity) {
      const formatted = formatArbitrageForAI(result.opportunity);

      return NextResponse.json({
        success: true,
        data: result.opportunity,
        formatted: formatted,
      });
    }

    return NextResponse.json({
      success: false,
      error: result.error,
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}
