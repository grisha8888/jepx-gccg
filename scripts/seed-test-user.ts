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

import { scryptAsync } from '@noble/hashes/scrypt.js';
import { getRandomValues } from 'uncrypto';
import { encodeHex, decodeHex } from 'oslo/encoding';
import { db } from '../lib/db';
import { user, account } from '../lib/db/schema';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';

// Scrypt parameters matching Better Auth
const SCRYPT_CONFIG = { N: 16384, r: 16, p: 1, dkLen: 64 };

/**
 * Hash password using scrypt (same as Better Auth)
 * Format: {salt}:{hash}
 */
async function hashPassword(password: string): Promise<string> {
  const salt = encodeHex(getRandomValues(new Uint8Array(16)));
  const hash = await scryptAsync(
    password.normalize('NFKC'),
    salt,
    SCRYPT_CONFIG
  );
  return `${salt}:${encodeHex(hash)}`;
}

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
      console.log('\n⚠️  Deleting and recreating to ensure password works...');

      // Delete the existing user (will cascade to accounts)
      await db.delete(user).where(eq(user.email, 'test@nocodegdn.com'));
      console.log('   ✅ Old user deleted');
    }

    // Create new user
    console.log('\n📧 Creating new test user...');
    console.log('   Email: test@nocodegdn.com');
    console.log('   Password: 123123123');

    // Use our hashPassword function (compatible with Better Auth)
    // Format: {salt}:{hash}
    const hashedPassword = await hashPassword('123123123');

    console.log('   ✅ Password hashed using scrypt');
    console.log('   Hash format:', hashedPassword.substring(0, 30) + '...');

    // Generate IDs
    const userId = randomUUID();
    const accountId = randomUUID();

    // Insert user
    await db.insert(user).values({
      id: userId,
      email: 'test@nocodegdn.com',
      name: 'Test User',
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Insert account with password (for email/password authentication)
    await db.insert(account).values({
      id: accountId,
      accountId: userId,
      providerId: 'credential', // Better Auth uses 'credential' for email/password
      userId: userId,
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log('✅ User created successfully');
    console.log('✅ Email verified for testing');

    console.log('\n✨ Test user ready!');
    console.log('   Email: test@nocodegdn.com');
    console.log('   Password: 123123123');
    console.log('   User ID:', userId);
    console.log('\n📝 Password hashed with scrypt - compatible with Better Auth sign-in');

  } catch (error) {
    console.error('\n❌ Error seeding test user:', error);
    throw error;
  }
}

// Run the seed function
seedTestUser()
  .then(() => {
    console.log('\n✅ Seed completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Seed failed:', error);
    process.exit(1);
  });
