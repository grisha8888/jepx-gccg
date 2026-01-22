#!/usr/bin/env node
/**
 * Create a test user using Better Auth's HTTP API
 */

async function createTestUser() {
  console.log('Creating test user via Better Auth API...');

  const response = await fetch('http://localhost:3000/api/auth/sign-up/email', {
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

  console.log('Response status:', response.status);
  const data = await response.json();
  console.log('Response data:', JSON.stringify(data, null, 2));

  if (response.ok) {
    console.log('\n✅ User created successfully via sign-up API!');
    console.log('   Email: test@nocodegdn.com');
    console.log('   Password: 123123123');
  } else {
    console.log('\n❌ Failed to create user');
    console.log('   Error:', data);
  }
}

createTestUser().catch(console.error);
