import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { strategies } from '@/lib/db/schema';
import { desc, eq } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth-utils';

// GET /api/strategies - List user's strategies
export async function GET(request: NextRequest) {
  try {
    // Check authentication - return 401 if not authenticated
    const { error, user } = await requireAuth();
    if (error) return error;

    const userId = user!.id;

    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    // Query strategies for this user
    const results = await db
      .select()
      .from(strategies)
      .where(eq(strategies.userId, userId))
      .orderBy(desc(strategies.createdAt))
      .limit(limit)
      .offset(offset);

    return NextResponse.json({
      strategies: results,
      pagination: {
        limit,
        offset,
        hasMore: results.length === limit,
      },
    });
  } catch (error) {
    console.error('Error fetching strategies:', error);
    return NextResponse.json(
      { error: 'Failed to fetch strategies' },
      { status: 500 }
    );
  }
}

// POST /api/strategies - Create a new strategy
export async function POST(request: NextRequest) {
  try {
    // Check authentication - return 401 if not authenticated
    const { error, user } = await requireAuth();
    if (error) return error;

    const userId = user!.id;

    const body = await request.json();
    const {
      name,
      description,
      strategyType,
      minSpreadThreshold,
      chargeStartPeriod,
      chargeEndPeriod,
      dischargeStartPeriod,
      dischargeEndPeriod,
      maxCyclesPerDay,
      configJson,
    } = body;

    // Validate required fields
    if (!name || !strategyType) {
      return NextResponse.json(
        { error: 'Missing required fields: name, strategyType' },
        { status: 400 }
      );
    }

    // Validate strategyType
    const validTypes = ['simple_arbitrage', 'threshold', 'ai_optimized'];
    if (!validTypes.includes(strategyType)) {
      return NextResponse.json(
        { error: `Invalid strategyType. Must be one of: ${validTypes.join(', ')}` },
        { status: 400 }
      );
    }

    // Create the strategy
    const result = await db
      .insert(strategies)
      .values({
        userId,
        name,
        description,
        strategyType,
        minSpreadThreshold,
        chargeStartPeriod,
        chargeEndPeriod,
        dischargeStartPeriod,
        dischargeEndPeriod,
        maxCyclesPerDay: maxCyclesPerDay || 2,
        configJson,
      })
      .returning();

    return NextResponse.json({ strategy: result[0] }, { status: 201 });
  } catch (error) {
    console.error('Error creating strategy:', error);
    return NextResponse.json(
      { error: 'Failed to create strategy' },
      { status: 500 }
    );
  }
}
