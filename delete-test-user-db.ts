import { db } from './lib/db';
import { user, account } from './lib/db/schema';
import { eq } from 'drizzle-orm';

async function deleteUser() {
  console.log('Deleting test user from database...');

  // Delete accounts first (foreign key constraint)
  const deleteAccounts = await db
    .delete(account)
    .where(eq(account.userId, (await db.select({ id: user.id }).from(user).where(eq(user.email, 'test@nocodegdn.com')))[0]?.id || 'test_1769084142943'));

  // Delete user
  const deleteUser = await db
    .delete(user)
    .where(eq(user.email, 'test@nocodegdn.com'));

  console.log('✅ Test user deleted');
  process.exit(0);
}

deleteUser().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
