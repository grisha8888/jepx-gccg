import { db } from './lib/db.ts';
import { user, account } from './lib/db/schema.ts';
import { eq } from 'drizzle-orm';

const users = await db.select({
  id: user.id,
  email: user.email,
  name: user.name,
}).from(user).where(eq(user.email, 'test@nocodegdn.com'));

console.log('Users:', users);

if (users.length > 0) {
  const accounts = await db.select({
    id: account.id,
    providerId: account.providerId,
    password: account.password,
  }).from(account).where(eq(account.userId, users[0].id));

  console.log('\nAccounts:');
  accounts.forEach(acc => {
    console.log('  Provider:', acc.providerId);
    console.log('  Password hash length:', acc.password?.length || 0);
    console.log('  Password hash (first 50 chars):', acc.password?.substring(0, 50));
  });
}

process.exit(0);
