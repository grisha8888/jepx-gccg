/**
 * Seed script to create a test user via HTTP API
 */

const BASE_URL = 'http://localhost:3000';

async function seedTestUser() {
  console.log('🌱 Starting test user seed...\n');

  try {
    // First, try to sign up (this will create the user with proper password hash)
    console.log('📧 Creating test user via Better Auth API...');
    console.log('   Email: test@nocodegdn.com');
    console.log('   Password: 123123123\n');

    const signUpResponse = await fetch(`${BASE_URL}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'test@nocodegdn.com',
        password: '123123123',
        name: 'Test User',
      }),
    });

    const signUpData = await signUpResponse.json();

    if (!signUpResponse.ok) {
      // If user already exists, that's OK
      if (signUpData.error && signUpData.error.message?.includes('already exists')) {
        console.log('✅ Test user already exists\n');
      } else {
        console.error('❌ Failed to create user:', signUpData);
        throw new Error(`Failed to create user: ${JSON.stringify(signUpData)}`);
      }
    } else {
      console.log('✅ User created successfully');
      console.log('   User ID:', signUpData.user?.id || 'N/A');
    }

    // Now verify the user can log in
    console.log('\n🔐 Testing login...');

    const loginResponse = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'test@nocodegdn.com',
        password: '123123123',
      }),
    });

    const loginData = await loginResponse.json();

    if (!loginResponse.ok) {
      console.log('❌ Login test FAILED');
      console.log('Error:', loginData.error);
      throw new Error('User created but login failed');
    }

    console.log('✅ Login test PASSED');
    console.log('   Session ID:', loginData.session?.id || 'N/A');

    console.log('\n✨ Test user ready!');
    console.log('   Email: test@nocodegdn.com');
    console.log('   Password: 123123123');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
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
