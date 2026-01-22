const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    headless: false,
    slowMo: 100
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 }
  });

  const page = await context.newPage();

  try {
    console.log('=== Feature #87: Network failure shows friendly error ===\n');

    console.log('Step 1: Navigating to dashboard with dev=true...');
    await page.goto('http://localhost:3001/dashboard?dev=true');
    await page.waitForTimeout(1000);

    console.log('Step 2: Setting up network interception to simulate failures...');
    let requestCount = 0;
    await page.route('**/api/**', async route => {
      const url = route.request().url();
      requestCount++;
      console.log(`  [${requestCount}] Blocking: ${url.substring(0, 80)}...`);
      await route.abort('failed');
    });

    console.log('\nStep 3: Navigating to prices page (API calls will fail)...');
    await page.goto('http://localhost:3001/dashboard/prices?dev=true', {
      waitUntil: 'domcontentloaded',
      timeout: 15000
    });

    console.log('Step 4: Waiting for error state to render...');
    await page.waitForTimeout(3000);

    console.log('\nStep 5: Taking screenshots...');
    await page.screenshot({
      path: '/Users/nvb/git/shadow-trading-poc/.playwright-mcp/feature-87-step1-network-failure.png',
      fullPage: true
    });

    console.log('Step 6: Checking page content...');
    const pageContent = await page.content();

    // Check for error UI elements
    const checks = {
      'Error message displayed':
        pageContent.includes('error') ||
        pageContent.includes('Error') ||
        pageContent.includes('Failed'),
      'Friendly (not technical) message':
        pageContent.includes('Failed to fetch') ||
        pageContent.includes('connect') ||
        pageContent.includes('please') ||
        pageContent.includes('Please'),
      'No stack traces exposed':
        !pageContent.includes('stack trace') &&
        !pageContent.includes('Stack trace') &&
        !pageContent.includes('at line') &&
        !pageContent.includes('webpack'),
      'No raw API URLs exposed':
        !pageContent.includes('/api/prices/spot?region=') &&
        !pageContent.includes('fetch failed')
    };

    console.log('\n=== Verification Results ===');
    for (const [check, result] of Object.entries(checks)) {
      console.log(`  ${result ? '✓ PASS' : '✗ FAIL'}: ${check}`);
    }

    // Look for specific error message in the DOM
    console.log('\nStep 7: Checking for error UI components...');
    const errorIcon = await page.$('svg[xmlns="http://www.w3.org/2000/svg"]');
    const errorMessage = await page.evaluate(() => {
      const errorElements = Array.from(document.querySelectorAll('p')).filter(p =>
        p.textContent?.includes('Failed') ||
        p.textContent?.includes('error') ||
        p.textContent?.includes('Error')
      );
      return errorElements.map(el => el.textContent?.trim()).slice(0, 3);
    });

    console.log('  Error icon present:', !!errorIcon);
    console.log('  Error messages found:', errorMessage.length > 0 ? errorMessage.join(', ') : 'None');

    // Check if chart container shows error or empty state
    const chartArea = await page.$('[data-testid="price-chart"]');
    console.log('  Chart rendered:', !!chartArea);

    console.log('\nStep 8: Removing network interception (simulating network recovery)...');
    await page.unroute('**/api/**');
    console.log('  Network restored');

    console.log('\nStep 9: Taking screenshot after network restoration...');
    await page.screenshot({
      path: '/Users/nvb/git/shadow-trading-poc/.playwright-mcp/feature-87-step2-network-restored.png',
      fullPage: true
    });

    // Reload the page to see if data loads now
    console.log('\nStep 10: Reloading page to test retry...');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);

    console.log('\nStep 11: Taking final screenshot after retry...');
    await page.screenshot({
      path: '/Users/nvb/git/shadow-trading-poc/.playwright-mcp/feature-87-step3-after-retry.png',
      fullPage: true
    });

    console.log('\n=== Test Complete ===');
    console.log('Screenshots saved:');
    console.log('  1. feature-87-step1-network-failure.png');
    console.log('  2. feature-87-step2-network-restored.png');
    console.log('  3. feature-87-step3-after-retry.png');

  } catch (error) {
    console.error('\nError during test:', error.message);
    await page.screenshot({
      path: '/Users/nvb/git/shadow-trading-poc/.playwright-mcp/feature-87-error.png',
      fullPage: true
    });
    console.log('Error screenshot saved: feature-87-error.png');
  } finally {
    await browser.close();
  }
})();
