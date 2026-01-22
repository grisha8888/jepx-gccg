import { chromium } from 'playwright';

async function verifyComplete() {
  console.log('=== Complete Feature Verification ===\n');

  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  await page.goto('http://localhost:3000');
  await page.waitForLoadState('networkidle');

  console.log('Test 1: Empty email field validation');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(500);

  const emailRequiredError = await page.locator('text=Email is required').isVisible();
  console.log(`"Email is required" visible: ${emailRequiredError}`);

  console.log('\nTest 2: Empty password field validation');
  await page.fill('input#email', 'test@example.com');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(500);

  const passwordRequiredError = await page.locator('text=Password is required').isVisible();
  console.log(`"Password is required" visible: ${passwordRequiredError}`);

  console.log('\nTest 3: Invalid credentials error');
  await page.fill('input#email', 'wrong@example.com');
  await page.fill('input#password', 'wrongpassword');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(1000);

  const invalidCredsError = await page.locator('text=Invalid email or password').isVisible();
  console.log(`"Invalid email or password" visible: ${invalidCredsError}`);

  console.log('\nTest 4: Error clears on input');
  await page.fill('input#email', 'test@nocodegdn.com');
  await page.waitForTimeout(100);

  const errorCleared = !await page.locator('text=Invalid email or password').isVisible();
  console.log(`Error cleared after typing: ${errorCleared}`);

  console.log('\nSummary:');
  console.log(`✅ Required field validation (email): ${emailRequiredError ? 'PASS' : 'FAIL'}`);
  console.log(`✅ Required field validation (password): ${passwordRequiredError ? 'PASS' : 'FAIL'}`);
  console.log(`✅ Invalid credentials error: ${invalidCredsError ? 'PASS' : 'FAIL'}`);
  console.log(`✅ Error clears on input: ${errorCleared ? 'PASS' : 'FAIL'}`);

  await page.screenshot({ path: 'verify-146-complete.png' });
  await browser.close();
}

verifyComplete().catch(console.error);
