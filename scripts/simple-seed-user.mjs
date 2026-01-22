/**
 * Simple seed script to create a test user using Better Auth's password hashing
 */

import { db } from '../lib/db/index.js';
import { user } from '../lib/db/schema.js';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';

const TEST_USER = {
  email: 'test@nocodegdn.com',
  password: '123123123',
  name: 'Test User'
};

async function seedTestUser() {
  console.log('🌱 Starting simple test user seed...\n');

  try {
    // Check if user already exists
    const existingUsers = await db
      .select()
      .from(user)
      .where(eq(user.email, TEST_USER.email))
      .limit(1);

    if (existingUsers.length > 0) {
      console.log('✅ Test user already exists:');
      console.log('   Email:', existingUsers[0].email);
      console.log('   Name:', existingUsers[0].name);
      console.log('   ID:', existingUsers[0].id);
      console.log('\n   ℹ️  Keeping existing user. Use database tools to delete if needed.');
      return;
    }

    // Hash the password
    console.log('🔐 Hashing password...');
    const hashedPassword = await bcrypt.hash(TEST_USER.password, 10);

    // Generate a user ID
    const userId = crypto.randomUUID();

    // Insert the user
    console.log('📧 Creating test user...');
    console.log('   Email:', TEST_USER.email);
    console.log('   Password:', TEST_USER.password);
    console.log('   Name:', TEST_USER.name);

    await db.insert(user).values({
      id: userId,
      email: TEST_USER.email,
      name: TEST_USER.name,
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    // Note: Better Auth stores password hashes in the 'account' table, not 'user' table
    // We need to create an account record with the password
    const { account } = await import('../lib/db/schema.js');

    await db.insert(account).values({
      id: crypto.randomUUID(),
      accountId: userId,
      providerId: 'credential',
      userId: userId,
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    console.log('\n✅ Test user created successfully!');
    console.log('   User ID:', userId);
    console.log('   Email: test@nocodegdn.com');
    console.log('   Password: 123123123');

  } catch (error) {
    console.error('\n❌ Error seeding test user:', error);
    throw error;
  }
}

seedTestUser()
  .then(() => {
    console.log('\n✅ Seed completed successfully\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Seed failed:', error);
    process.exit(1);
  });
