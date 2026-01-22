import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './lib/db/schema';

const connectionString = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/shadow_trading";

const client = postgres(connectionString);
const db = drizzle(client, { schema });

async function checkTestUser() {
  try {
    console.log('Checking for test user...');

    // Check if user exists
    const users = await db.select({
      id: schema.user.id,
      email: schema.user.email,
      name: schema.user.name,
    }).from(schema.user);

    console.log('Total users found:', users.length);
    console.log('Users:', JSON.stringify(users, null, 2));

    // Find test user
    const testUser = users.find(u => u.email === 'test@nocodegdn.com');
    if (testUser) {
      console.log('\n✅ Test user found!');
      console.log('ID:', testUser.id);
      console.log('Email:', testUser.email);
      console.log('Name:', testUser.name);
    } else {
      console.log('\n❌ Test user NOT found!');
    }

    // Check sessions table
    const sessions = await db.select().from(schema.session).limit(5);
    console.log('\nActive sessions:', sessions.length);

    // Check accounts table (for auth providers)
    const accounts = await db.select().from(schema.account);
    console.log('Accounts:', JSON.stringify(accounts, null, 2));

  } catch (error) {
    console.error('Error checking test user:', error);
  } finally {
    await client.end();
  }
}

checkTestUser();
