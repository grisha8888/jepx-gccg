import { getDb, chatMessage, chat } from './lib/db/index';

async function checkChatMessages() {
  const db = getDb();

  // Check for chats
  const chats = await db.select().from(chat).limit(5);
  console.log('Chats found:', chats.length);
  chats.forEach(c => {
    console.log(`- Chat ID: ${c.id}, User ID: ${c.userId}`);
  });

  // Check for messages
  const messages = await db.select().from(chatMessage).orderBy(chatMessage.createdAt);
  console.log('\nMessages found:', messages.length);
  messages.forEach(m => {
    console.log(`- Message ID: ${m.id}, Chat ID: ${m.chatId}, Role: ${m.role}, Content: ${m.content.substring(0, 50)}...`);
  });
}

checkChatMessages().catch(console.error);
