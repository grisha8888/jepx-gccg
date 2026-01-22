#!/usr/bin/env node

/**
 * Create test user via browser automation
 */

import { chromium } from 'playwright';

const TEST_USER = {
  email: 'test@nocodegdn.com',
  password: '123123123',
  name: 'Test User'
};

const BASE_URL = 'http://localhost:3000';

async function createTestUser() {
  console.log('🌱 Creating test user via browser...\n');

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Navigate to home page
    console.log('📍 Navigating to login page...');
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');
    console.log('✅ Page loaded\n');

    // Look for a "Sign Up" link or check if we can create a user
    console.log('🔍 Checking if there is a sign up option...');

    // First, let's try to sign up (if there's a link)
    const signUpLink = await page.locator('a:has-text("Sign Up"), a:has-text("Register"), a:has-text("Create account")').count();

    if (signUpLink > 0) {
      console.log('   Found sign up link, clicking...');
      await page.locator('a:has-text("Sign Up"), a:has-text("Register"), a:has-text("Create account")').first().click();
      await page.waitForLoadState('networkidle');

      // Fill out sign up form
      await page.fill('input[name="name"], input[placeholder*="name"]', TEST_USER.name);
      await page.fill('input[type="email"]', TEST_USER.email);
      await page.fill('input[type="password"]', TEST_USER.password);

      // Submit
      await page.click('button[type="submit"]');

      // Wait for response
      await page.waitForTimeout(3000);

      const currentUrl = page.url();
      if (currentUrl.includes('/dashboard')) {
        console.log('✅ User created and logged in successfully!');
        console.log('   Email:', TEST_USER.email);
        console.log('   Password:', TEST_USER.password);
      } else {
        console.log('⚠️  May have failed - check browser');
        await page.screenshot({ path: 'test-user-creation-result.png' });
      }
    } else {
      console.log('   No sign up link found');
      console.log('   ℹ️  You may need to manually create the test user');
      console.log('   ℹ️  Expected credentials:');
      console.log('      Email:', TEST_USER.email);
      console.log('      Password:', TEST_USER.password);

      // Check if login with test user works
      console.log('\n🔐 Testing if test user already exists...');
      await page.fill('input[type="email"]', TEST_USER.email);
      await page.fill('input[type="password"]', TEST_USER.password);
      await page.click('button[type="submit"]');

      try {
        await Promise.race([
          page.waitForURL('**/dashboard', { timeout: 5000 }),
          page.waitForSelector('text=Invalid email or password', { timeout: 3000 })
        ]);

        const currentUrl = page.url();
        if (currentUrl.includes('/dashboard')) {
          console.log('✅ Test user already exists and login works!');
        } else {
          console.log('❌ Test user does not exist or password is incorrect');
          console.log('   You need to create the test user first.');
          console.log('   Try accessing the app via browser and looking for a sign-up option.');
        }
      } catch (e) {
        console.log('⚠️  Could not determine user status');
      }
    }

    console.log('\nPress Ctrl+C to close browser...');

    // Keep browser open for manual intervention if needed
    await new Promise(() => {}); // Never resolve

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await browser.close();
  }
}

createTestUser().catch(console.error);
