#!/usr/bin/env node
// Test Feature #101: Cascade delete removes chat messages

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { aiChats, aiMessages } from './lib/db/schema.ts';
import { eq, desc } from 'drizzle-orm';

const sql = postgres('postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading');
const db = drizzle(sql);

async function testCascadeDelete() {
  console.log('=== Testing Cascade Delete for Feature #101 ===\n');

  try {
    // Step 1: Find an existing chat with messages
    const chats = await db
      .select()
      .from(aiChats)
      .orderBy(desc(aiChats.id))
      .limit(1);

    if (chats.length === 0) {
      console.log('❌ No chats found in database.');
      console.log('   Please send a message to AI chat first to create test data.\n');
      await sql.end();
      process.exit(1);
    }

    const chatToDelete = chats[0];
    console.log(`✅ Found chat #${chatToDelete.id}: "${chatToDelete.title || '(no title)'}"`);
    console.log(`   Created: ${chatToDelete.createdAt}`);

    // Step 2: Count messages before deletion
    const messagesBefore = await db
      .select()
      .from(aiMessages)
      .where(eq(aiMessages.chatId, chatToDelete.id));

    console.log(`✅ Found ${messagesBefore.length} messages in chat #${chatToDelete.id}`);

    if (messagesBefore.length === 0) {
      console.log('❌ Chat has no messages. Cascade delete cannot be tested.\n');
      await sql.end();
      process.exit(1);
    }

    // Show some message previews
    console.log('\nMessages before deletion:');
    messagesBefore.slice(0, 3).forEach((msg, i) => {
      const preview = msg.content.substring(0, 50).replace(/\n/g, ' ');
      console.log(`  ${i + 1}. [${msg.role}] ${preview}${msg.content.length > 50 ? '...' : ''}`);
    });

    // Step 3: Delete the chat (cascade should delete messages)
    console.log(`\n⏳ Deleting chat #${chatToDelete.id}...`);
    await db.delete(aiChats).where(eq(aiChats.id, chatToDelete.id));
    console.log('✅ Chat deleted successfully');

    // Step 4: Verify messages are also deleted
    const messagesAfter = await db
      .select()
      .from(aiMessages)
      .where(eq(aiMessages.chatId, chatToDelete.id));

    console.log(`\n✅ Verified: ${messagesAfter.length} messages remain (expected: 0)`);

    if (messagesAfter.length === 0) {
      console.log('\n🎉 SUCCESS! Cascade delete is working correctly.');
      console.log('   ✓ Chat deleted');
      console.log('   ✓ All associated messages automatically deleted');
      console.log('\nFeature #101: CASCADE DELETE - PASSED ✅\n');
      await sql.end();
      process.exit(0);
    } else {
      console.log('\n❌ FAILURE! Cascade delete is NOT working.');
      console.log(`   ✗ Expected 0 messages, found ${messagesAfter.length}`);
      console.log('\nFeature #101: CASCADE DELETE - FAILED ❌\n');
      await sql.end();
      process.exit(1);
    }
  } catch (error) {
    console.error('\n❌ Error during cascade delete test:', error.message);
    await sql.end();
    process.exit(1);
  }
}

testCascadeDelete();
