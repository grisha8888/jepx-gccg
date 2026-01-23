import { getDb, user, session } from './lib/db/index';
import { randomBytes } from 'crypto';

async function createDevSession() {
  const db = getDb();

  // Get the dev user
  const users = await db.select().from(user).limit(1);
  if (users.length === 0) {
    console.log('No users found');
    return;
  }

  const devUser = users[0];
  console.log('Found user:', devUser.email, devUser.id);

  // Create a session token (used as both id and token)
  const sessionToken = randomBytes(32).toString('base64url');

  // Create session
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  const now = new Date();

  const [newSession] = await db.insert(session)
    .values({
      id: sessionToken,
      userId: devUser.id,
      token: sessionToken,
      expiresAt: expiresAt,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  console.log('\nCreated session:');
  console.log('ID/Token:', sessionToken);
  console.log('Expires:', expiresAt);
  console.log('\nSet this as cookie: better-auth.session_token=' + sessionToken);
}

createDevSession().catch(console.error);
