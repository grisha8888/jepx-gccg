/**
 * Create test user using Better Auth API
 *
 * This approach uses Better Auth's internal API to hash the password correctly,
 * ensuring that the generated password hash will work with Better Auth's verification.
 */

import { auth } from '../lib/auth';
import { db } from '../lib/db';
import { user, account } from '../lib/db/schema';
import { eq } from 'drizzle-orm';

async function createTestUserViaBetterAuth() {
  console.log('🌱 Creating test user via Better Auth API...');

  try {
    // Check if user already exists
    const existingUsers = await db
      .select()
      .from(user)
      .where(eq(user.email, 'test@nocodegdn.com'))
      .limit(1);

    if (existingUsers.length > 0) {
      console.log('⚠️  Test user already exists, deleting...');
      await db.delete(user).where(eq(user.email, 'test@nocodegdn.com'));
      console.log('✅ Old user deleted');
    }

    // Use Better Auth's API to sign up (this will hash the password correctly)
    console.log('\n📧 Creating user via Better Auth API...');

    // Better Auth doesn't expose a direct signup API for server-side use,
    // so we need to use a workaround with the password hashing
    //
    // Instead, let's use the hashPassword function if available

    // Try importing Better Auth's internal password hashing
    const { createPasswordHash } = await import(
      'better-auth/dist/plugins/password'
    );

    if (!createPasswordHash) {
      throw new Error('Better Auth password hashing function not found');
    }

    // Hash the password using Better Auth's function
    const hashedPassword = await createPasswordHash('123123123');

    console.log('Password hashed via Better Auth API');
    console.log('Hash length:', hashedPassword.length);
    console.log('Hash format:', hashedPassword.substring(0, 50) + '...');

    // Create the user directly in the database
    const userId = crypto.randomUUID();

    await db.insert(user).values({
      id: userId,
      email: 'test@nocodegdn.com',
      name: 'Test User',
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Create the account with the properly hashed password
    const accountId = crypto.randomUUID();
    await db.insert(account).values({
      id: accountId,
      accountId: userId,
      providerId: 'credential',
      userId: userId,
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log('\n✅ Test user created successfully!');
    console.log('   Email: test@nocodegdn.com');
    console.log('   Password: 123123123');
    console.log('   User ID:', userId);

  } catch (error) {
    console.error('\n❌ Error creating test user:', error);
    throw error;
  }
}

createTestUserViaBetterAuth()
  .then(() => {
    console.log('\n✅ Done!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Failed:', err);
    process.exit(1);
  });
