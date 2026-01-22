const { db } = require('./lib/db/index.js');
const { user } = require('./lib/db/schema.js');

async function createSecondUser() {
  try {
    // Check if user2 exists
    const existing = await db
      .select()
      .from(user)
      .where((u) => u.email === 'user2@test.local')
      .limit(1);

    if (existing.length > 0) {
      console.log('✅ User2 already exists:', existing[0]);
      return existing[0];
    }

    // Create second user
    const result = await db
      .insert(user)
      .values({
        email: 'user2@test.local',
        name: 'Second Test User',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    console.log('✅ Second user created:', result[0]);
    return result[0];

  } catch (error) {
    console.error('❌ Error creating second user:', error);
    throw error;
  }
}

createSecondUser();
