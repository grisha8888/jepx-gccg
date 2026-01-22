import { getDb, user } from './lib/db/index';

async function checkUsers() {
  const db = getDb();
  const users = await db.select().from(user).limit(5);
  console.log('Users found:', users.length);
  users.forEach(u => {
    console.log(`- ID: ${u.id}, Email: ${u.email}, Name: ${u.name}`);
  });

  if (users.length > 0) {
    console.log('\nFirst user ID:', users[0].id);
  }
}

checkUsers().catch(console.error);
