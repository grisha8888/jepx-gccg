// Test script to verify password authentication before fixing
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: false });
const page = await browser.newPage();
await page.goto('http://localhost:3002');

// Try to login with WRONG password
await page.fill('#email', 'test@nocodegdn.com');
await page.fill('#password', 'wrongpassword123');
await page.click('button[type="submit"]');

// Wait for response
await page.waitForTimeout(3000);

// Check if login succeeded (should NOT with wrong password if auth is working)
const currentUrl = page.url();
console.log('After wrong password, URL is:', currentUrl);

if (currentUrl.includes('dashboard')) {
  console.log('❌ REGRESSION: Wrong password allowed login! autoSignIn is bypassing password check.');
} else {
  console.log('✅ GOOD: Wrong password blocked');
}

await browser.close();
process.exit(0);
