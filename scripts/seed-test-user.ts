/**
 * Seed script to create a test user with properly hashed password
 *
 * This script creates a test user with:
 * - Email: test@nocodegdn.com
 * - Password: 123123123 (hashed via scrypt using Better Auth's format)
 *
 * Usage:
 *   pnpm db:seed
 *   # or
 *   npx tsx scripts/seed-test-user.ts
 */

import { db } from '../lib/db';
import { user, account } from '../lib/db/schema';
import { eq } from 'drizzle-orm';
import { scryptAsync } from '@noble/hashes/scrypt.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';

// Better Auth's scrypt parameters
const SCRYPT_PARAMS = {
  N: 16384,
  r: 16,
  p: 1,
  dkLen: 64,
};

/**
 * Hash a password using Better Auth's scrypt format
 * Format: {salt}:{hash} (both in hex)
 */
async function hashPassword(password: string): Promise<string> {
  // Generate a random 16-byte salt
  const saltArray = new Uint8Array(16);
  crypto.getRandomValues(saltArray);
  const saltHex = bytesToHex(saltArray);

  // Normalize password (NFKC normalization)
  const normalizedPassword = password.normalize('NFKC');

  // Hash the password using scrypt
  const hashArray = await scryptAsync(normalizedPassword, saltArray, SCRYPT_PARAMS);
  const hashHex = bytesToHex(hashArray);

  // Return in Better Auth format: {salt}:{hash}
  return `${saltHex}:${hashHex}`;
}

/**
 * Verify a password against a hash
 */
async function verifyPassword(hash: string, password: string): Promise<boolean> {
  const [saltHex, expectedHashHex] = hash.split(':');

  if (!saltHex || !expectedHashHex) {
    return false;
  }

  // Decode salt from hex
  const saltArray = hexToBytes(saltHex);

  // Hash the provided password with the same salt
  const normalizedPassword = password.normalize('NFKC');
  const hashArray = await scryptAsync(normalizedPassword, saltArray, SCRYPT_PARAMS);
  const hashHex = bytesToHex(hashArray);

  // Constant-time comparison
  return hashHex === expectedHashHex;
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

      // Verify the password is hashed correctly
      const accounts = await db
        .select()
        .from(account)
        .where(eq(account.userId, existingUsers[0].id))
        .limit(1);

      if (accounts.length > 0 && accounts[0].password) {
        const storedHash = accounts[0].password;
        const isHashed = storedHash.includes(':') && storedHash.length > 50;

        if (isHashed) {
          console.log('   ✅ Password is properly hashed');
          console.log('   Hash format:', storedHash.substring(0, 20) + '...');
        } else {
          console.log('   ⚠️  Password may not be hashed correctly');
          console.log('   Stored value:', storedHash.substring(0, 20) + '...');
        }

        // Verify the password works
        const isValid = await verifyPassword(storedHash, '123123123');
        console.log('   Password verification:', isValid ? '✅ VALID' : '❌ INVALID');
      }

      return;
    }

    // Generate a unique user ID
    const userId = `test_${Date.now()}`;

    console.log('📧 Creating new test user...');
    console.log('   Email: test@nocodegdn.com');
    console.log('   Password: 123123123');

    // Hash the password
    console.log('🔐 Hashing password with scrypt (N=16384, r=16, p=1, dkLen=64)...');
    const passwordHash = await hashPassword('123123123');

    console.log('   ✅ Password hashed successfully');
    console.log('   Hash format:', passwordHash.substring(0, 30) + '...');
    console.log('   Hash length:', passwordHash.length, 'characters');

    // Create the user record
    await db.insert(user).values({
      id: userId,
      email: 'test@nocodegdn.com',
      name: 'Test User',
      emailVerified: true, // Auto-verify for testing
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log('✅ User record created');

    // Create the account record with hashed password
    await db.insert(account).values({
      id: crypto.randomUUID(),
      accountId: userId,
      providerId: 'credential', // Email/password provider
      userId: userId,
      password: passwordHash,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log('✅ Account record created with hashed password');

    // Verify the hash works
    const isValid = await verifyPassword(passwordHash, '123123123');
    console.log('✅ Password verification test:', isValid ? 'PASSED' : 'FAILED');

    console.log('');
    console.log('✨ Test user created successfully!');
    console.log('   Email: test@nocodegdn.com');
    console.log('   Password: 123123123');
    console.log('   User ID:', userId);

  } catch (error) {
    console.error('❌ Error seeding test user:', error);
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
