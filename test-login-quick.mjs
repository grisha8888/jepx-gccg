import { chromium } from 'playwright';

async function quickTest() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  await page.goto('http://localhost:3000');
  await page.waitForLoadState('networkidle');

  // Take screenshot
  await page.screenshot({ path: 'test-login-page.png', fullPage: true });

  // Try to find elements
  const emailInput = await page.locator('input#email');
  const passwordInput = await page.locator('input#password');
  const submitBtn = await page.locator('button[type="submit"]');

  console.log('Email input visible:', await emailInput.isVisible());
  console.log('Password input visible:', await passwordInput.isVisible());
  console.log('Submit button visible:', await submitBtn.isVisible());

  // Fill with wrong credentials
  await emailInput.fill('wrong@example.com');
  await passwordInput.fill('123123123');
  await submitBtn.click();

  // Wait and check
  await page.waitForTimeout(2000);

  // Check all possible error indicators
  const toast = await page.locator('[role="status"]').count();
  const alert = await page.locator('.destructive').count();
  const errorMsg = await page.locator('text=Invalid').count();

  console.log('Toast count:', toast);
  console.log('Destructive elements:', alert);
  console.log('Invalid text elements:', errorMsg);

  // Take screenshot of result
  await page.screenshot({ path: 'test-after-wrong-creds.png', fullPage: true });

  // Get page content
  const content = await page.content();
  console.log('Page contains "Invalid email or password":', content.includes('Invalid email or password'));

  await browser.close();
}

quickTest().catch(console.error);
