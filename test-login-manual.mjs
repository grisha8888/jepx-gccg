/**
 * Manual test of login functionality
 */

import { chromium } from 'playwright';

async function testLogin() {
  const browser = await chromium.launch({ headless: false, slowMo: 500 });
  const page = await browser.newPage();

  // Enable detailed console logging
  page.on('console', msg => {
    const text = msg.text();
    if (text.includes('error') || text.includes('Error') || text.includes('fail')) {
      console.log(`Console ${msg.type()}: ${text}`);
    }
  });

  page.on('response', async response => {
    const url = response.url();
    if (url.includes('/api/auth/sign-in')) {
      console.log(`\n=== Sign In API Call ===`);
      console.log(`URL: ${url}`);
      console.log(`Status: ${response.status()}`);

      try {
        const body = await response.text();
        console.log(`Response: ${body.substring(0, 200)}...`);
      } catch (e) {
        console.log(`Response: [binary or empty]`);
      }
    }
  });

  console.log('Navigating to login page...\n');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

  console.log('Filling in credentials...');
  await page.fill('input#email', 'test@nocodegdn.com');
  await page.fill('input#password', '123123123');

  console.log('Clicking Sign In button...\n');
  await page.click('button[type="submit"]');

  console.log('Waiting 5 seconds for response...\n');
  await page.waitForTimeout(5000);

  console.log(`\nCurrent URL: ${page.url()}`);
  console.log('Screenshot saved as: test-login-result.png');
  await page.screenshot({ path: 'test-login-result.png', fullPage: true });

  await browser.close();
}

testLogin().catch(console.error);
