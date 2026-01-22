const { Client } = require('pg');
const bcrypt = require('bcrypt');

async function createTestUser() {
  const client = new Client({
    connectionString: 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading'
  });

  try {
    await client.connect();

    // Check if user exists
    const result = await client.query('SELECT * FROM user WHERE email = $1', ['test@example.com']);

    if (result.rows.length > 0) {
      console.log('Test user already exists:', result.rows[0].id);
      console.log('User ID:', result.rows[0].id);
      console.log('Email:', result.rows[0].email);
    } else {
      // Create test user
      const hashedPassword = await bcrypt.hash('password123', 10);

      const insertResult = await client.query(
        `INSERT INTO "user" (email, name, email_verified, created_at)
         VALUES ($1, $2, $3, $4)
         RETURNING id, email, name`,
        ['test@example.com', 'Test User', true, new Date()]
      );

      console.log('Test user created successfully!');
      console.log('User ID:', insertResult.rows[0].id);
      console.log('Email:', insertResult.rows[0].email);
      console.log('Name:', insertResult.rows[0].name);

      // Insert password
      await client.query(
        `INSERT INTO account (user_id, account_id, provider_id, password)
         VALUES ($1, $2, $3, $4)`,
        [insertResult.rows[0].id, 'test-account-id', 'credential', hashedPassword]
      );

      console.log('Password set: password123');
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.end();
  }
}

createTestUser();
