import { db } from './lib/db/index.ts';
import { user } from './lib/db/schema.ts';

async function checkDevUser() {
  try {
    const users = await db.select().from(user).where(eq(user.email, 'dev@test.local'));
    if (users.length > 0) {
      console.log('Dev user exists:');
      console.log(JSON.stringify(users[0], null, 2));
    } else {
      console.log('Dev user does not exist');
    }
  } catch (error) {
    console.error('Error:', error);
  }
  process.exit(0);
}

checkDevUser();
