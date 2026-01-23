import { getDb, aiChats, aiMessages } from './lib/db/index';
import { eq } from 'drizzle-orm';

async function verifyChatDeleted() {
  const db = getDb();

  // Check if chat ID 7 exists
  const chats = await db.select().from(aiChats).where(eq(aiChats.id, 7));
  console.log('Chat ID 7 exists:', chats.length > 0 ? 'YES ❌' : 'NO ✅');

  // Check if any messages for chat ID 7 exist
  const messages = await db.select().from(aiMessages).where(eq(aiMessages.chatId, 7));
  console.log('Messages for chat ID 7 exist:', messages.length > 0 ? 'YES ❌' : 'NO ✅');

  // List all remaining chats
  const allChats = await db.select().from(aiChats);
  console.log('\nAll remaining chats:');
  allChats.forEach(c => {
    console.log(`- Chat ID: ${c.id}, User: ${c.userId}, Context: ${c.context}`);
  });
}

verifyChatDeleted().catch(console.error);
