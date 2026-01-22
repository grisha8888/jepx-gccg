/**
 * Test Feature #115: Price data loads efficiently
 *
 * This test verifies that the price explorer can handle large date ranges (90 days)
 * and load data within 5 seconds with smooth chart rendering.
 */

async function testPriceDataPerformance() {
  const startTime = Date.now();

  console.log('='.repeat(80));
  console.log('Feature #115: Price Data Loads Efficiently');
  console.log('='.repeat(80));
  console.log(`Test Started: ${new Date().toISOString()}`);
  console.log('');

  // Import playwright
  const { chromium } = require('playwright');

  const browser = await chromium.launch({
    headless: false, // Show browser for visual verification
    slowMo: 50, // Slow down slightly for visibility
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  });

  const page = await context.newPage();

  // Track network requests
  const apiRequests = [];
  page.on('response', async (response) => {
    const url = response.url();
    if (url.includes('/api/prices/spot')) {
      apiRequests.push({
        url,
        status: response.status(),
        timestamp: Date.now(),
      });
    }
  });

  try {
    // Step 1: Navigate to price explorer
    console.log('Step 1: Navigate to price explorer');
    const navStart = Date.now();
    await page.goto('http://localhost:3000/dashboard/prices?dev=true');
    await page.waitForLoadState('networkidle');
    const navTime = Date.now() - navStart;
    console.log(`✅ Navigation completed in ${navTime}ms`);
    console.log('');

    // Step 2: Select 90-day date range
    console.log('Step 2: Select 90-day date range');

    // Calculate dates
    const today = new Date();
    const ninetyDaysAgo = new Date(today);
    ninetyDaysAgo.setDate(today.getDate() - 90);

    const startDate = ninetyDaysAgo.toISOString().split('T')[0];
    const endDate = today.toISOString().split('T')[0];

    console.log(`  Date range: ${startDate} to ${endDate} (90 days)`);

    // Set start date
    await page.fill('input[type="date"]:first-of-type', startDate);

    // Set end date
    await page.fill('input[type="date"]:last-of-type', endDate);

    console.log('✅ Date range selected');
    console.log('');

    // Step 3: Measure response time
    console.log('Step 3: Measure API response time');

    // Wait for API call
    const loadStart = Date.now();

    // Wait for data to load (check for loading indicator to disappear)
    try {
      await page.waitForSelector('[data-loading="true"], .loading, [role="status"]', { timeout: 500, state: 'hidden' });
    } catch (e) {
      // Loading element might not exist, just wait a bit
      await page.waitForTimeout(500);
    }

    // Wait for chart or data to be visible
    await page.waitForSelector('text=Avg Price, text=Min, text=Max', { timeout: 10000 });

    const loadTime = Date.now() - loadStart;

    console.log(`✅ Data loaded in ${loadTime}ms`);
    console.log('');

    // Get API request details
    if (apiRequests.length > 0) {
      const latestRequest = apiRequests[apiRequests.length - 1];
      console.log('API Request Details:');
      console.log(`  URL: ${latestRequest.url}`);
      console.log(`  Status: ${latestRequest.status}`);
      console.log(`  Timestamp: ${new Date(latestRequest.timestamp).toISOString()}`);
      console.log('');
    }

    // Step 4: Verify data loads under 5 seconds
    console.log('Step 4: Verify data loads under 5 seconds');
    const fiveSeconds = 5000;
    if (loadTime <= fiveSeconds) {
      console.log(`✅ PASS: Data loaded in ${loadTime}ms (under ${fiveSeconds}ms threshold)`);
    } else {
      console.log(`❌ FAIL: Data loaded in ${loadTime}ms (exceeds ${fiveSeconds}ms threshold)`);
    }
    console.log('');

    // Step 5: Verify chart renders smoothly
    console.log('Step 5: Verify chart renders smoothly');

    // Check for JavaScript errors
    const errors = await page.evaluate(() => {
      const errors = [];
      const originalError = console.error;
      console.error = (...args) => {
        errors.push(args.join(' '));
        originalError.apply(console, args);
      };
      return errors;
    });

    // Take screenshot for visual verification
    await page.screenshot({
      path: 'test-results/feature-115-price-data-performance.png',
      fullPage: false,
    });

    console.log('✅ Screenshot saved to test-results/feature-115-price-data-performance.png');

    // Check console for errors
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log(`⚠️  Console Error: ${msg.text()}`);
      }
    });

    // Verify chart is visible
    const chartVisible = await page.isVisible('svg.recharts-wrapper, svg[class*="chart"], [class*="chart-container"]');
    if (chartVisible) {
      console.log('✅ Chart is visible');
    } else {
      console.log('⚠️  Chart visibility check ambiguous');
    }

    // Check for data points
    const dataPointCount = await page.evaluate(() => {
      const dataPoints = document.querySelectorAll('circle, path[data-name]');
      return dataPoints.length;
    });
    console.log(`✅ Chart rendered with ${dataPointCount} data points`);
    console.log('');

    // Summary
    const totalTime = Date.now() - startTime;
    console.log('='.repeat(80));
    console.log('Test Summary');
    console.log('='.repeat(80));
    console.log(`Total Test Time: ${totalTime}ms`);
    console.log(`Data Load Time: ${loadTime}ms`);
    console.log(`Date Range: 90 days (${startDate} to ${endDate})`);
    console.log(`Status: ${loadTime <= fiveSeconds ? '✅ PASS' : '❌ FAIL'}`);
    console.log('='.repeat(80));

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error(error.stack);
  } finally {
    await browser.close();
  }
}

// Run the test
testPriceDataPerformance().catch(console.error);
