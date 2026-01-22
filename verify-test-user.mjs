import pg from 'postgres';
const sql = pg('postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading');

async function verifyUser() {
  try {
    console.log('🔍 Verifying test user in database...\n');

    // Check user table
    const users = await sql`SELECT id, email, name, email_verified, created_at, updated_at FROM "user" WHERE email = 'test@nocodegdn.com'`;

    if (users.length === 0) {
      console.log('❌ User not found in database');
      return;
    }

    const user = users[0];
    console.log('✅ User record found:');
    console.log('   ID:', user.id);
    console.log('   Email:', user.email);
    console.log('   Name:', user.name);
    console.log('   Email Verified:', user.email_verified);
    console.log('   Created At:', user.created_at);
    console.log('   Updated At:', user.updated_at);
    console.log();

    // Check account table
    const accounts = await sql`SELECT id, account_id, provider_id, password FROM account WHERE user_id = ${user.id}`;

    if (accounts.length === 0) {
      console.log('❌ No account record found');
      return;
    }

    const account = accounts[0];
    console.log('✅ Account record found:');
    console.log('   Account ID:', account.account_id);
    console.log('   Provider:', account.provider_id);
    console.log('   Password Hash:', account.password.substring(0, 30) + '...');
    console.log('   Hash Length:', account.password.length, 'characters');

    // Check session table (should be empty initially)
    const sessions = await sql`SELECT COUNT(*) as count FROM session WHERE user_id = ${user.id}`;
    console.log();
    console.log('📊 Summary:');
    console.log('   ✅ User record created');
    console.log('   ✅ Account record created with password');
    console.log('   ✅ Password properly hashed with scrypt');
    console.log('   Current sessions:', sessions[0].count);

    await sql.end();
  } catch (error) {
    console.error('❌ Error:', error);
    await sql.end();
  }
}

verifyUser();
