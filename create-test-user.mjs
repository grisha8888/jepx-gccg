import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const query = postgres('postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading');

const db = drizzle(query);

async function createTestUser() {
  try {
    // Check if user exists
    const existingUsers = await query`SELECT id, email FROM "user" WHERE email = 'test@example.com'`;

    if (existingUsers.length > 0) {
      console.log('Test user already exists:', existingUsers[0]);
      return existingUsers[0];
    }

    // Create a user directly (bypassing auth for testing)
    const result = await query`
      INSERT INTO "user" (email, name, "createdAt", "updatedAt")
      VALUES ('test@example.com', 'Test User', NOW(), NOW())
      RETURNING id, email, name
    `;

    console.log('Created test user:', result[0]);
    return result[0];
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await query.end();
  }
}

createTestUser();
