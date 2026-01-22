import { db } from './lib/db';
import { user, account } from './lib/db/schema';
import { eq } from 'drizzle-orm';

async function deleteDevUser() {
  try {
    // First delete account records
    await db.delete(account).where(eq(account.email, 'dev@test.local'));
    console.log('Deleted account records for dev@test.local');

    // Then delete user
    const deleted = await db.delete(user).where(eq(user.email, 'dev@test.local'));
    console.log('Deleted user dev@test.local');

  } catch (error) {
    console.error('Error:', error);
  }
}

deleteDevUser();
