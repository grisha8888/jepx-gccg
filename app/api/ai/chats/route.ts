import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { aiChats, aiMessages } from '@/lib/db/schema';
import { eq, desc, count } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth-utils';

// GET /api/ai/chats - List all AI chats for the current user
export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const { error, user } = await requireAuth();
    if (error) return error;

    const userId = user!.id;

    // Get all chats for this user with message counts
    const chats = await db
      .select({
        id: aiChats.id,
        title: aiChats.title,
        context: aiChats.context,
        contextId: aiChats.contextId,
        createdAt: aiChats.createdAt,
        updatedAt: aiChats.updatedAt,
        messageCount: count(aiMessages.id),
      })
      .from(aiChats)
      .leftJoin(aiMessages, eq(aiMessages.chatId, aiChats.id))
      .where(eq(aiChats.userId, userId))
      .groupBy(aiChats.id)
      .orderBy(desc(aiChats.updatedAt));

    return NextResponse.json({ chats });
  } catch (error) {
    console.error('Error fetching chats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch chats' },
      { status: 500 }
    );
  }
}
