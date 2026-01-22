import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { aiChats, aiMessages } from '@/lib/db/schema';
import { eq, desc } from 'drizzle-orm';
import { requireAuth } from '@/lib/auth-utils';

// GET /api/ai/chats/[id] - Get a single AI chat with its messages
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication
    const { error, user } = await requireAuth();
    if (error) return error;

    const { id } = await params;
    const chatId = parseInt(id, 10);

    if (isNaN(chatId)) {
      return NextResponse.json(
        { error: 'Invalid chat ID' },
        { status: 400 }
      );
    }

    const userId = user!.id;

    // First check if chat exists and user owns it
    const existing = await db
      .select()
      .from(aiChats)
      .where(eq(aiChats.id, chatId))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Chat not found' },
        { status: 404 }
      );
    }

    // Check if user owns this chat
    if (existing[0].userId !== userId) {
      return NextResponse.json(
        { error: 'You do not have permission to access this chat' },
        { status: 403 }
      );
    }

    // Get messages for this chat
    const messages = await db
      .select()
      .from(aiMessages)
      .where(eq(aiMessages.chatId, chatId))
      .orderBy(aiMessages.createdAt);

    return NextResponse.json({ chat: existing[0], messages });
  } catch (error) {
    console.error('Error fetching chat:', error);
    return NextResponse.json(
      { error: 'Failed to fetch chat' },
      { status: 500 }
    );
  }
}

// DELETE /api/ai/chats/[id] - Delete an AI chat and its messages
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check authentication
    const { error, user } = await requireAuth();
    if (error) return error;

    const { id } = await params;
    const chatId = parseInt(id, 10);

    if (isNaN(chatId)) {
      return NextResponse.json(
        { error: 'Invalid chat ID' },
        { status: 400 }
      );
    }

    const userId = user!.id;

    // First check if chat exists at all
    const existing = await db
      .select()
      .from(aiChats)
      .where(eq(aiChats.id, chatId))
      .limit(1);

    if (existing.length === 0) {
      return NextResponse.json(
        { error: 'Chat not found' },
        { status: 404 }
      );
    }

    // Check if user owns this chat
    if (existing[0].userId !== userId) {
      return NextResponse.json(
        { error: 'You do not have permission to delete this chat' },
        { status: 403 }
      );
    }

    // Delete the chat - messages will cascade delete due to foreign key constraint
    await db
      .delete(aiChats)
      .where(eq(aiChats.id, chatId));

    return NextResponse.json({ success: true, message: 'Chat deleted' });
  } catch (error) {
    console.error('Error deleting chat:', error);
    return NextResponse.json(
      { error: 'Failed to delete chat' },
      { status: 500 }
    );
  }
}
