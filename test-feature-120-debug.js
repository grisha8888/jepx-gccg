const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  await page.goto('http://localhost:3000/dashboard/assets/new?dev=true');
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: 'test-results/feature-120-debug-page.png' });
  console.log('Page loaded');
  console.log('Page title:', await page.title());
  console.log('URL:', page.url());

  // Check if there's a form
  const formExists = await page.locator('form').count();
  console.log('Forms found:', formExists);

  // Check all inputs
  const inputs = await page.locator('input').all();
  console.log('Inputs found:', inputs.length);

  await browser.close();
})();
