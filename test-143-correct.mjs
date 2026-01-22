// Test script to verify password authentication with correct password
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: false });
const page = await browser.newPage();
await page.goto('http://localhost:3004');

// Try to login with CORRECT password
await page.fill('#email', 'test@nocodegdn.com');
await page.fill('#password', '123123123');
await page.click('button[type="submit"]');

// Wait for response
await page.waitForTimeout(5000);

// Check if login succeeded
const currentUrl = page.url();
console.log('After correct password, URL is:', currentUrl);

if (currentUrl.includes('dashboard')) {
  console.log('✅ GOOD: Correct password allowed login');

  // Check if user is authenticated
  const hasLogout = await page.locator('text=Sign Out').count();
  if (hasLogout > 0) {
    console.log('✅ User is authenticated');
  }
} else {
  console.log('❌ PROBLEM: Correct password did not allow login');
}

await browser.close();
process.exit(0);
