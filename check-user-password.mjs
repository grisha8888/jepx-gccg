import { getDb } from './lib/db/index.ts';
import * as schema from './lib/db/schema.ts';
import { eq } from 'drizzle-orm';

async function checkPassword() {
  const db = getDb();
  const users = await db.select({
    id: schema.user.id,
    email: schema.user.email,
    name: schema.user.name,
  }).from(schema.user).where(eq(schema.user.email, 'test@nocodegdn.com'));

  console.log('Users:', users);

  if (users.length > 0) {
    const accounts = await db.select({
      id: schema.account.id,
      providerId: schema.account.providerId,
      password: schema.account.password,
    }).from(schema.account).where(eq(schema.account.userId, users[0].id));

    console.log('\nAccounts:');
    accounts.forEach(acc => {
      console.log('  Provider:', acc.providerId);
      console.log('  Password hash length:', acc.password?.length || 0);
      console.log('  Password hash (first 100 chars):', acc.password?.substring(0, 100));
    });
  }

  process.exit(0);
}

checkPassword();
