import { db } from './lib/db/index.js';
import { user, session } from './lib/db/schema.js';
import { hash } from 'bcrypt';

async function createTestUser() {
  const email = 'test@example.com';
  const password = await hash('testpassword', 10);

  // Create test user
  const [newUser] = await db.insert(user)
    .values({
      email,
      name: 'Test User',
      emailVerified: true,
    })
    .returning();

  console.log('Created user:', newUser);

  // Create session token (simplified - normally better-auth handles this)
  const sessionToken = 'test-session-token-' + Date.now();

  const [newSession] = await db.insert(session)
    .values({
      userId: newUser.id,
      token: sessionToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    })
    .returning();

  console.log('Created session:', newSession);
  console.log('Session token:', sessionToken);
}

createTestUser().catch(console.error);
