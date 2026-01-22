#!/usr/bin/env node

/**
 * Test password length validation
 */

import { chromium } from 'playwright';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

async function testPasswordValidation() {
  console.log('🧪 Test: Password length validation (minimum 6 characters)');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Fill with valid email but short password
    await page.fill('#email', 'test@example.com');
    await page.fill('#password', '12345'); // Only 5 characters
    await page.screenshot({ path: 'verification/feature-158-password-short.png' });

    // Try to submit
    await page.click('button[type="submit"]');
    await page.waitForTimeout(500);

    // Check for password error
    const passwordErrorVisible = await page.isVisible('text=Password must be at least 6 characters');
    console.log(`  Password error visible: ${passwordErrorVisible}`);

    if (passwordErrorVisible) {
      console.log('  ✅ Password length validation works');
      await page.screenshot({ path: 'verification/feature-158-password-validation.png' });
      return true;
    } else {
      console.log('  ⚠️  Password error not visible (may be using different validation)');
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

testPasswordValidation().then(success => {
  if (success) {
    console.log('\n✅ Password validation: PASSED');
    process.exit(0);
  } else {
    console.log('\n❌ Password validation: FAILED (or uses different approach)');
    process.exit(1);
  }
});
