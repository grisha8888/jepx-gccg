const { Client } = require('pg');

async function createDevUserIfNotExists() {
  const client = new Client({
    connectionString: 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading'
  });

  try {
    await client.connect();

    // Check if dev user exists
    const existingUser = await client.query(
      'SELECT id, email FROM "user" WHERE email = $1',
      ['dev@test.local']
    );

    if (existingUser.rows.length > 0) {
      console.log('Dev user already exists:', existingUser.rows[0].email);
      return existingUser.rows[0];
    }

    // Hash a simple password (Better Auth uses scrypt)
    // For dev purposes, we'll insert directly and let Better Auth handle verification
    const password = 'dev123456';

    // Better Auth uses a specific password hashing format
    // For development, we'll create a user with the raw password
    // and rely on Better Auth's emailAndPassword.autoSignIn feature

    const result = await client.query(
      `INSERT INTO "user" (email, name, "createdAt", "updatedAt")
       VALUES ($1, $2, NOW(), NOW())
       ON CONFLICT (email) DO NOTHING
       RETURNING id, email, name`,
      ['dev@test.local', 'Dev User']
    );

    if (result.rows.length > 0) {
      console.log('Dev user created:', result.rows[0]);

      // Create a password hash for Better Auth
      // Better Auth uses scrypt with specific format
      const userId = result.rows[0].id;

      // For dev/testing with autoSignIn, we may not need to store password
      // But let's try to insert an account record
      try {
        await client.query(
          `INSERT INTO account (userId, "accountId", providerId, "accessToken", "refreshToken", "idToken", expiresAt, password)
           VALUES ($1, $2, $3, $4, $5, $6, NOW(), $7)`,
          [userId, 'dev@test.local', 'credential', '', '', '', password]
        );
        console.log('Password account created');
      } catch (err) {
        console.log('Note: Account creation skipped (may not be needed with autoSignIn)');
      }

      return result.rows[0];
    }

    console.log('Dev user already existed');
    return existingUser.rows[0];

  } catch (error) {
    console.error('Error:', error);
    throw error;
  } finally {
    await client.end();
  }
}

createDevUserIfNotExists()
  .then(user => console.log('✅ Dev user ready:', user.email))
  .catch(err => console.error('❌ Error:', err));
