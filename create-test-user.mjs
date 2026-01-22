import { auth } from './lib/auth.ts';

async function createTestUser() {
  try {
    const result = await auth.api.signUpEmail({
      body: {
        email: 'dev@test.local',
        password: 'devpassword123',
        name: 'Dev User',
      },
    });
    console.log('User created:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Error creating user:', error);
    process.exit(1);
  }
}

createTestUser();
