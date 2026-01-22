#!/usr/bin/env node
/**
 * Feature #157: Simple test - verify login works with test user
 */

import { chromium } from 'playwright';

const TEST_EMAIL = 'test@nocodegdn.com';
const TEST_PASSWORD = '123123123';
const BASE_URL = 'http://localhost:3000';

async function main() {
  console.log('=== Feature #157: Login Test ===\n');

  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  try {
    // Navigate to login page
    console.log('[1] Navigating to login page...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.screenshot({ path: 'verification/feature-157-simple-01-login.png' });

    // Check if already logged in
    const currentUrl = page.url();
    if (currentUrl.includes('/dashboard')) {
      console.log('   Already logged in - on dashboard');
      await page.screenshot({ path: 'verification/feature-157-simple-02-dashboard.png' });
      console.log('\n✅ SUCCESS: User is logged in!');
      console.log('   Dashboard URL:', currentUrl);
    } else {
      console.log('   On login page, attempting login...');

      // Fill credentials
      await page.locator('input#email').fill(TEST_EMAIL);
      await page.locator('input#password').fill(TEST_PASSWORD);
      await page.screenshot({ path: 'verification/feature-157-simple-03-filled.png' });

      // Submit
      await page.locator('button[type="submit"]').click();

      // Wait for navigation
      await page.waitForNavigation({ timeout: 10000 }).catch(() => {});

      const finalUrl = page.url();
      console.log('   Final URL:', finalUrl);
      await page.screenshot({ path: 'verification/feature-157-simple-04-final.png' });

      if (finalUrl.includes('/dashboard')) {
        console.log('\n✅ SUCCESS: Login successful!');
        console.log('   Redirected to dashboard');

        // Verify we can access protected routes
        console.log('\n[2] Testing access to protected routes...');
        await page.goto(`${BASE_URL}/dashboard/assets`);
        await page.waitForLoadState('networkidle');
        console.log('   Assets page accessible:', page.url().includes('/assets') ? '✓' : '✗');
      } else {
        console.log('\n⚠️  Login may have failed');
        const errorVisible = await page.locator('div.rounded-md.bg-destructive\\/15').isVisible().catch(() => false);
        if (errorVisible) {
          const errorText = await page.locator('div.rounded-md.bg-destructive\\/15 p').textContent();
          console.log('   Error message:', errorText);
        }
      }
    }

    console.log('\n=== Test Complete ===');

  } catch (error) {
    console.error('✗ Error:', error.message);
    await page.screenshot({ path: 'verification/feature-157-simple-error.png' });
  } finally {
    await browser.close();
  }
}

main().catch(console.error);
