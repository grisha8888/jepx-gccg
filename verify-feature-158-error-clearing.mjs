#!/usr/bin/env node

/**
 * Test that error messages clear when user starts typing
 */

import { chromium } from 'playwright';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

async function testErrorClearing() {
  console.log('🧪 Test: Error messages clear on user input');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Submit invalid credentials to trigger error
    await page.fill('#email', 'wrong@example.com');
    await page.fill('#password', 'wrongpassword');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2000);

    const errorVisible = await page.isVisible('text=Invalid email or password');
    console.log(`  Error visible after failed login: ${errorVisible}`);
    await page.screenshot({ path: 'verification/feature-158-error-visible.png' });

    // Now type in email field - error should clear
    await page.fill('#email', 'test@example.com');
    await page.waitForTimeout(100);

    const errorAfterEmail = await page.isVisible('text=Invalid email or password');
    console.log(`  Error visible after typing email: ${errorAfterEmail}`);
    await page.screenshot({ path: 'verification/feature-158-error-cleared-email.png' });

    // Also test password field clearing error
    await page.fill('#email', 'wrong@example.com');
    await page.fill('#password', 'wrongpassword');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2000);

    await page.fill('#password', 'newpassword');
    await page.waitForTimeout(100);

    const errorAfterPassword = await page.isVisible('text=Invalid email or password');
    console.log(`  Error visible after typing password: ${errorAfterPassword}`);
    await page.screenshot({ path: 'verification/feature-158-error-cleared-password.png' });

    if (!errorAfterEmail && !errorAfterPassword) {
      console.log('  ✅ Error messages clear on user input');
      return true;
    } else {
      console.log('  ⚠️  Error messages may not clear properly');
      return false;
    }

  } catch (error) {
    console.log(`  ❌ Test failed: ${error.message}`);
    return false;
  } finally {
    await context.close();
    await browser.close();
  }
}

testErrorClearing().then(success => {
  if (success) {
    console.log('\n✅ Error clearing: PASSED');
    process.exit(0);
  } else {
    console.log('\n❌ Error clearing: FAILED');
    process.exit(1);
  }
});
