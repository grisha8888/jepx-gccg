const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    headless: false,
    slowMo: 500
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 }
  });

  const page = await context.newPage();

  try {
    console.log('Step 1: Setting up network interception...');

    // Intercept all API requests to simulate network failure
    await page.route('**/api/**', async route => {
      const url = route.request().url();
      console.log(`Blocking API call: ${url}`);
      await route.abort('failed');
    });

    console.log('Step 2: Navigating to prices page (API calls will fail)...');
    await page.goto('http://localhost:3001/dashboard/prices?dev=true', {
      waitUntil: 'domcontentloaded',
      timeout: 10000
    });

    // Wait for error to appear
    await page.waitForTimeout(3000);

    console.log('Step 3: Taking screenshot...');
    await page.screenshot({
      path: '/Users/nvb/git/shadow-trading-poc/.playwright-mcp/feature-87-network-error-test.png',
      fullPage: true
    });

    console.log('Step 4: Checking page content for error handling...');
    const pageContent = await page.content();

    const checks = {
      'Has error indicator or message':
        pageContent.includes('error') ||
        pageContent.includes('Error') ||
        pageContent.includes('Connection') ||
        pageContent.includes('Problem'),
      'Has retry functionality':
        pageContent.includes('retry') ||
        pageContent.includes('Retry') ||
        pageContent.includes('Try again'),
      'Has friendly message (not technical)':
        pageContent.includes('connect') ||
        pageContent.includes('internet') ||
        pageContent.includes('server')
    };

    console.log('\n=== Feature #87 Verification Results ===');
    for (const [check, result] of Object.entries(checks)) {
      console.log(`[${result ? '✓' : '✗'}] ${check}`);
    }

    console.log('\nScreenshot saved: feature-87-network-error-test.png');

  } catch (error) {
    console.error('Error:', error.message);
    await page.screenshot({
      path: '/Users/nvb/git/shadow-trading-poc/.playwright-mcp/feature-87-error-screenshot.png',
      fullPage: true
    });
  } finally {
    await browser.close();
  }
})();
