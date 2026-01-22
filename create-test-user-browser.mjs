/**
 * Create test user using Playwright browser automation
 * This ensures the password is hashed using Better Auth's exact method
 */

import { chromium } from 'playwright';

const BASE_URL = 'http://localhost:3000';

async function createTestUser() {
  console.log('🌱 Creating test user via browser...\n');

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Navigate to a page where we can execute JavaScript
    await page.goto(BASE_URL);

    // Execute Better Auth's signUp API directly in the browser console
    const result = await page.evaluate(async () => {
      // Import better-auth react client
      const { createAuthClient } = await import('/node_modules/better-auth/react/dist/index.js');

      const authClient = createAuthClient({
        baseURL: window.location.origin,
      });

      // Try to sign up
      const signUpResult = await authClient.signUp.email({
        email: 'test@nocodegdn.com',
        password: '123123123',
        name: 'Test User',
      });

      return signUpResult;
    });

    if (result.error) {
      console.log('❌ Failed to create user:', result.error);
    } else {
      console.log('✅ User created successfully!');
      console.log('   User ID:', result.data?.user?.id);
      console.log('   Email:', result.data?.user?.email);
    }

    // Test login
    console.log('\n🔐 Testing login...');
    const loginResult = await page.evaluate(async () => {
      const { createAuthClient } = await import('/node_modules/better-auth/react/dist/index.js');

      const authClient = createAuthClient({
        baseURL: window.location.origin,
      });

      const loginResult = await authClient.signIn.email({
        email: 'test@nocodegdn.com',
        password: '123123123',
      });

      return loginResult;
    });

    if (loginResult.error) {
      console.log('❌ Login failed:', loginResult.error);
    } else {
      console.log('✅ Login successful!');
      console.log('   Session ID:', loginResult.data?.session?.id);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await browser.close();
  }
}

createTestUser().catch(console.error);
