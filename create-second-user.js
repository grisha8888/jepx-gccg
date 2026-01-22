const { Client } = require('pg');

async function createSecondUser() {
  const client = new Client({
    connectionString: 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading'
  });

  try {
    await client.connect();

    // Create a second user
    const result = await client.query(
      `INSERT INTO "user" (email, name, "createdAt", "updatedAt")
       VALUES ($1, $2, NOW(), NOW())
       ON CONFLICT (email) DO UPDATE SET name = $2
       RETURNING id, email, name`,
      ['user2@test.local', 'Second Test User']
    );

    console.log('✅ Second user created:', result.rows[0]);
    return result.rows[0];

  } catch (error) {
    console.error('❌ Error creating second user:', error);
    throw error;
  } finally {
    await client.end();
  }
}

createSecondUser();
