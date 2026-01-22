const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log('=== Verifying Loading Spinner ===\n');

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('http://localhost:3000');
  await page.waitForLoadState('networkidle');

  // Fill form and submit to trigger loading state
  await page.fill('input[type="email"]', 'test@nocodegdn.com');
  await page.fill('input[type="password"]', 'wrong-password');

  // Click submit and immediately check for loading state
  const submitPromise = page.click('button[type="submit"]');

  // Check if loading spinner appears (it should be in the DOM even when not loading)
  const hasLoadingSpinnerInHTML = await page.locator('button[type="submit"] svg').count() > 0;
  console.log(`Loading spinner HTML present: ${hasLoadingSpinnerInHTML}`);

  // Wait for the click to complete
  await submitPromise;

  // Wait a bit for error to appear
  await page.waitForTimeout(500);

  // Take screenshot of error state
  await page.screenshot({ path: 'verification/feature-156-loading-error.png', fullPage: true });
  console.log('Error state screenshot saved');

  // Check if error message displays properly
  const errorMessage = await page.locator('.text-destructive').textContent();
  console.log(`Error message displayed: "${errorMessage?.trim()}"`);

  console.log('\n=== Loading Spinner Verification Complete ===\n');

  await browser.close();
})();
