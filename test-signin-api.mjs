/**
 * Test the sign-in API endpoint directly
 */

async function testSignInAPI() {
  console.log('Testing sign-in API endpoint...\n');

  try {
    // First get CSRF token
    const csrfResponse = await fetch('http://localhost:3000/api/auth/csrf');
    const csrfData = await csrfResponse.json();

    console.log('CSRF Response:', csrfData);

    // Now try to sign in
    const signInResponse = await fetch('http://localhost:3000/api/auth/sign-in/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': csrfData.csrfToken,
      },
      body: JSON.stringify({
        email: 'test@nocodegdn.com',
        password: '123123123',
      }),
      credentials: 'include',
    });

    console.log('\nSign In Status:', signInResponse.status);
    console.log('Sign In OK:', signInResponse.ok);

    const responseText = await signInResponse.text();
    console.log('\nResponse Body:', responseText);

    const cookies = signInResponse.headers.getSetCookie();
    console.log('\nCookies:', cookies);

  } catch (error) {
    console.error('Error:', error);
  }
}

testSignInAPI();
