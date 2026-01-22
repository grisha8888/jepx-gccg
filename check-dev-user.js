const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading'
});

async function checkUsers() {
  try {
    await client.connect();

    // Get all users
    const result = await client.query('SELECT id, email, name FROM "user" ORDER BY id LIMIT 10');

    console.log('Users in database:');
    result.rows.forEach(user => {
      console.log(`- ID: ${user.id}, Email: ${user.email}, Name: ${user.name}`);
    });

    // Check if dev@test.local exists
    const devUser = await client.query('SELECT * FROM "user" WHERE email = $1', ['dev@test.local']);

    if (devUser.rows.length > 0) {
      console.log('\nDev user exists:', devUser.rows[0]);

      // Get account info
      const account = await client.query('SELECT * FROM account WHERE user_id = $1', [devUser.rows[0].id]);
      console.log('Account info:', account.rows[0]);
    } else {
      console.log('\nDev user does not exist');
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.end();
  }
}

checkUsers();
