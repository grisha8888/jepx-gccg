/**
 * Seed script to create a test user with properly hashed password
 *
 * This script creates a test user with:
 * - Email: test@nocodegdn.com
 * - Password: 123123123 (hashed via Better Auth's internal hashing)
 *
 * Usage:
 *   pnpm db:seed
 *   # or
 *   npx tsx scripts/seed-test-user.ts
 */

import { auth } from '../lib/auth';
import { db } from '../lib/db';
import { user } from '../lib/db/schema';
import { eq } from 'drizzle-orm';


async function seedTestUser() {
  console.log('🌱 Starting test user seed...');

  try {
    // Check if user already exists
    const existingUsers = await db
      .select()
      .from(user)
      .where(eq(user.email, 'test@nocodegdn.com'))
      .limit(1);

    if (existingUsers.length > 0) {
      console.log('✅ Test user already exists:');
      console.log('   Email:', existingUsers[0].email);
      console.log('   Name:', existingUsers[0].name);
      console.log('   ID:', existingUsers[0].id);
      console.log('   Password: 123123123');

      // Test login to verify password works
      console.log('\n🔐 Testing password verification...');
      const loginResult = await auth.api.signInEmail({
        body: {
          email: 'test@nocodegdn.com',
          password: '123123123',
        },
      });

      if (loginResult.error || !loginResult.data) {
        console.log('   ❌ Password verification FAILED');
        console.log('   Error:', loginResult.error);
        console.log('\n⚠️  User exists but password is invalid. Deleting and recreating...');

        // Delete the existing user (this will cascade delete accounts)
        await db.delete(user).where(eq(user.email, 'test@nocodegdn.com'));
        console.log('   ✅ Old user deleted');
      } else {
        console.log('   ✅ Password verification PASSED');
        return;
      }
    }

    // Create new user using Better Auth's API
    console.log('\n📧 Creating new test user using Better Auth API...');
    console.log('   Email: test@nocodegdn.com');
    console.log('   Password: 123123123');

    const signUpResult = await auth.api.signUpEmail({
      body: {
        email: 'test@nocodegdn.com',
        password: '123123123',
        name: 'Test User',
      },
    });

    if (signUpResult.error || !signUpResult.data) {
      throw new Error(`Failed to create user: ${JSON.stringify(signUpResult.error)}`);
    }

    console.log('✅ User created successfully via Better Auth');

    // Update emailVerified to true for testing
    await db
      .update(user)
      .set({ emailVerified: true })
      .where(eq(user.email, 'test@nocodegdn.com'));

    console.log('✅ Email verified for testing');

    // Verify the user can log in
    console.log('\n🔐 Testing login with new credentials...');
    const loginResult = await auth.api.signInEmail({
      body: {
        email: 'test@nocodegdn.com',
        password: '123123123',
      },
    });

    if (loginResult.error || !loginResult.data) {
      console.log('   ❌ Login test FAILED');
      console.log('   Error:', loginResult.error);
      throw new Error('User created but login failed');
    }

    console.log('   ✅ Login test PASSED');

    console.log('\n✨ Test user created successfully!');
    console.log('   Email: test@nocodegdn.com');
    console.log('   Password: 123123123');
    console.log('   User ID:', loginResult.data?.user?.id || 'N/A');

  } catch (error) {
    console.error('\n❌ Error seeding test user:', error);
    throw error;
  }
}

// Run the seed function
seedTestUser()
  .then(() => {
    console.log('');
    console.log('✅ Seed completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('');
    console.error('❌ Seed failed:', error);
    process.exit(1);
  });
