#!/usr/bin/env node

/**
 * Feature #101 Test: Deleting chat removes messages (cascade delete)
 *
 * This script verifies:
 * 1. Can create a chat entry
 * 2. Can create messages for that chat
 * 3. Can list chats
 * 4. Deleting a chat removes all associated messages (cascade)
 * 5. Cannot access deleted chat
 */

import postgres from 'postgres';

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading';
const API_BASE = 'http://localhost:3000';

async function main() {
  console.log('=== Feature #101 Test: Deleting chat removes messages ===\n');

  // Connect to database
  const sql = postgres(DATABASE_URL);

  try {
    // Use dev test user ID (matches auth-utils.ts DEV_TEST_USER.id)
    const userId = 'dev-test-user-001';
    console.log(`✅ Using dev test user: ${userId}\n`);

    // Step 1: Create a test chat
    console.log('Step 2: Creating test chat...');
    const chatResult = await sql`
      INSERT INTO ai_chats (user_id, title, context, created_at, updated_at)
      VALUES (${userId}, 'FEATURE_101_TEST_CHAT', 'general', NOW(), NOW())
      RETURNING id
    `;
    const chatId = chatResult[0].id;
    console.log(`✅ Created chat with ID: ${chatId}\n`);

    // Step 2: Create test messages
    console.log('Step 3: Creating test messages...');
    await sql`
      INSERT INTO ai_messages (chat_id, role, content, created_at)
      VALUES
        (${chatId}, 'user', 'Hello, this is a test message for feature 101', NOW()),
        (${chatId}, 'assistant', 'This is a response from the AI assistant', NOW()),
        (${chatId}, 'user', 'Another test message', NOW()),
        (${chatId}, 'assistant', 'Final response', NOW())
    `;

    // Verify messages were created
    const messagesBefore = await sql`
      SELECT COUNT(*) as count FROM ai_messages WHERE chat_id = ${chatId}
    `;
    console.log(`✅ Created ${messagesBefore[0].count} messages for chat ${chatId}\n`);

    // Step 3: Verify chat appears in list
    console.log('Step 4: Verifying chat appears in list...');
    const listResponse = await fetch(`${API_BASE}/api/ai/chats`, {
      headers: {
        'Referer': `${API_BASE}/dashboard?dev=true`
      }
    });
    if (!listResponse.ok) {
      const error = await listResponse.text();
      console.error('❌ Failed to list chats:', error);
      process.exit(1);
    }
    const listData = await listResponse.json();
    const testChat = listData.chats?.find(c => c.id === chatId);
    if (!testChat) {
      console.error('❌ Test chat not found in list');
      process.exit(1);
    }
    console.log(`✅ Chat ${chatId} found in list with ${testChat.messagecount} messages\n`);

    // Step 4: Delete the chat via API
    console.log('Step 5: Deleting chat via API...');
    const deleteResponse = await fetch(`${API_BASE}/api/ai/chats/${chatId}`, {
      method: 'DELETE',
      headers: {
        'Referer': `${API_BASE}/dashboard?dev=true`
      }
    });

    if (!deleteResponse.ok) {
      const errorData = await deleteResponse.text();
      console.error(`❌ Failed to delete chat: ${deleteResponse.status} ${errorData}`);
      process.exit(1);
    }
    console.log('✅ Chat deletion API call succeeded\n');

    // Step 5: Verify messages were cascade deleted
    console.log('Step 6: Verifying messages were cascade deleted...');
    const messagesAfter = await sql`
      SELECT COUNT(*) as count FROM ai_messages WHERE chat_id = ${chatId}
    `;
    const remainingMessages = messagesAfter[0].count;
    if (remainingMessages > 0) {
      console.error(`❌ CASCADE DELETE FAILED: ${remainingMessages} messages still exist after chat deletion`);
      process.exit(1);
    }
    console.log('✅ All messages cascade deleted (0 messages remaining)\n');

    // Step 6: Verify chat is gone
    console.log('Step 7: Verifying chat is deleted...');
    const chatAfter = await sql`
      SELECT COUNT(*) as count FROM ai_chats WHERE id = ${chatId}
    `;
    const remainingChats = chatAfter[0].count;
    if (remainingChats > 0) {
      console.error('❌ Chat still exists in database after deletion');
      process.exit(1);
    }
    console.log('✅ Chat successfully deleted from database\n');

    // Step 7: Verify GET returns 404
    console.log('Step 8: Verifying deleted chat returns 404...');
    const getResponse = await fetch(`${API_BASE}/api/ai/chats/${chatId}`, {
      headers: {
        'Referer': `${API_BASE}/dashboard?dev=true`
      }
    });
    if (getResponse.status !== 404) {
      console.error(`❌ Expected 404 for deleted chat, got ${getResponse.status}`);
      process.exit(1);
    }
    console.log('✅ Deleted chat correctly returns 404\n');

    console.log('=== Feature #101 PASSED ✅ ===');
    console.log('\nSummary:');
    console.log('- Created chat with 4 messages');
    console.log('- Verified chat appears in list API');
    console.log('- Deleted chat via API');
    console.log('- Verified cascade delete removed all messages');
    console.log('- Verified chat no longer exists');
    console.log('- Verified API returns 404 for deleted chat');

  } finally {
    await sql.end();
  }
}

main().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
