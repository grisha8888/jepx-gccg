/**
 * Test the login API endpoint with test user credentials
 */
async function testLoginAPI() {
  console.log('🌐 Testing login API...\n');

  try {
    // Test sign in
    const response = await fetch('http://localhost:3000/api/auth/sign-in/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'test@nocodegdn.com',
        password: '123123123',
      }),
      redirect: 'manual',
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));

    const text = await response.text();
    console.log('Response body:', text);

    if (response.status === 200 || response.status === 302 || response.status === 303) {
      console.log('\n✅ Login API accepts test user credentials');
    } else {
      console.log('\n❌ Login failed with status:', response.status);
    }
  } catch (error) {
    console.error('❌ Error testing login API:', error.message);
  }
}

testLoginAPI();
