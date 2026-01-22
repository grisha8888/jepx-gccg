const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  // Test 1: Desktop view
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('http://localhost:3000');
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: 'verification/feature-156-01-desktop.png', fullPage: true });
  console.log('Desktop screenshot saved');

  // Test 2: Tablet view
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('http://localhost:3000');
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: 'verification/feature-156-02-tablet.png', fullPage: true });
  console.log('Tablet screenshot saved');

  // Test 3: Mobile view
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('http://localhost:3000');
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: 'verification/feature-156-03-mobile.png', fullPage: true });
  console.log('Mobile screenshot saved');

  await browser.close();
})();
