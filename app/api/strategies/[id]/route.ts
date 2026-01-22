import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { strategies } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth-utils';

// GET /api/strategies/[id] - Get a specific strategy
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication
    const { error, user } = await requireAuth();
    if (error) return error;

    const { id } = await params;
    const strategyId = parseInt(id, 10);

    if (isNaN(strategyId)) {
      return NextResponse.json(
        { error: 'Invalid strategy ID' },
        { status: 400 }
      );
    }

    // First check if strategy exists at all
    const strategyExists = await db
      .select()
      .from(strategies)
      .where(eq(strategies.id, strategyId))
      .limit(1);

    if (strategyExists.length === 0) {
      return NextResponse.json(
        { error: 'Strategy not found' },
        { status: 404 }
      );
    }

    // Check if user owns this strategy
    if (strategyExists[0].userId !== user!.id) {
      return NextResponse.json(
        { error: 'You do not have permission to access this strategy' },
        { status: 403 }
      );
    }

    const result = strategyExists;

    return NextResponse.json({ strategy: result[0] });
  } catch (error) {
    console.error('Error fetching strategy:', error);
    return NextResponse.json(
      { error: 'Failed to fetch strategy' },
      { status: 500 }
    );
  }
}

// PUT /api/strategies/[id] - Update a strategy
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication
    const { error, user } = await requireAuth();
    if (error) return error;

    const { id } = await params;
    const strategyId = parseInt(id, 10);

    if (isNaN(strategyId)) {
      return NextResponse.json(
        { error: 'Invalid strategy ID' },
        { status: 400 }
      );
    }

    // First check if strategy exists at all
    const existing = await db
      .select()
      .from(strategies)
      .where(eq(strategies.id, strategyId))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Strategy not found' },
        { status: 404 }
      );
    }

    // Check if user owns this strategy
    if (existing[0].userId !== user!.id) {
      return NextResponse.json(
        { error: 'You do not have permission to modify this strategy' },
        { status: 403 }
      );
    }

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
      isActive,
    } = body;

    // Validate strategyType if provided
    if (strategyType) {
      const validTypes = ['simple_arbitrage', 'threshold', 'ai_optimized'];
      if (!validTypes.includes(strategyType)) {
        return NextResponse.json(
          { error: `Invalid strategyType. Must be one of: ${validTypes.join(', ')}` },
          { status: 400 }
        );
      }
    }

    // Build update object with only provided fields
    const updateData: Record<string, any> = {
      updatedAt: new Date(),
    };

    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (strategyType !== undefined) updateData.strategyType = strategyType;
    if (minSpreadThreshold !== undefined) updateData.minSpreadThreshold = minSpreadThreshold;
    if (chargeStartPeriod !== undefined) updateData.chargeStartPeriod = chargeStartPeriod;
    if (chargeEndPeriod !== undefined) updateData.chargeEndPeriod = chargeEndPeriod;
    if (dischargeStartPeriod !== undefined) updateData.dischargeStartPeriod = dischargeStartPeriod;
    if (dischargeEndPeriod !== undefined) updateData.dischargeEndPeriod = dischargeEndPeriod;
    if (maxCyclesPerDay !== undefined) updateData.maxCyclesPerDay = maxCyclesPerDay;
    if (configJson !== undefined) updateData.configJson = configJson;
    if (isActive !== undefined) updateData.isActive = isActive;

    // Update the strategy
    const result = await db
      .update(strategies)
      .set(updateData)
      .where(eq(strategies.id, strategyId))
      .returning();

    return NextResponse.json({ strategy: result[0] });
  } catch (error) {
    console.error('Error updating strategy:', error);
    return NextResponse.json(
      { error: 'Failed to update strategy' },
      { status: 500 }
    );
  }
}

// DELETE /api/strategies/[id] - Delete a strategy
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication
    const { error, user } = await requireAuth();
    if (error) return error;

    const { id } = await params;
    const strategyId = parseInt(id, 10);

    if (isNaN(strategyId)) {
      return NextResponse.json(
        { error: 'Invalid strategy ID' },
        { status: 400 }
      );
    }

    // First check if strategy exists at all
    const existing = await db
      .select()
      .from(strategies)
      .where(eq(strategies.id, strategyId))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Strategy not found' },
        { status: 404 }
      );
    }

    // Check if user owns this strategy
    if (existing[0].userId !== user!.id) {
      return NextResponse.json(
        { error: 'You do not have permission to delete this strategy' },
        { status: 403 }
      );
    }

    // Delete the strategy
    await db
      .delete(strategies)
      .where(eq(strategies.id, strategyId));

    return NextResponse.json({ success: true, message: 'Strategy deleted' });
  } catch (error) {
    console.error('Error deleting strategy:', error);
    return NextResponse.json(
      { error: 'Failed to delete strategy' },
      { status: 500 }
    );
  }
}
