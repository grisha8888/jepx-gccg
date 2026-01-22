/**
 * Feature #46 Verification: Strategies list page loads
 *
 * Requirements:
 * 1. Navigate to http://localhost:3000/dashboard/strategies?dev=true
 * 2. Verify the page title "Trading Strategies" is visible
 * 3. Verify "Create New Strategy" button is visible
 * 4. Verify list area is visible (either empty state with "No Strategies Yet" or strategies list)
 */

const { chromium } = require('playwright');
const path = require('path');

async function verifyFeature46() {
  console.log('Feature #46: Strategies list page loads');
  console.log('='.repeat(50));

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const results = {
    passed: true,
    checks: []
  };

  try {
    // Step 1: Navigate to the strategies page
    console.log('\n1. Navigating to /dashboard/strategies?dev=true...');
    await page.goto('http://localhost:3000/dashboard/strategies?dev=true', {
      waitUntil: 'networkidle',
      timeout: 30000
    });
    results.checks.push({ name: 'Page navigation', passed: true });
    console.log('   PASS: Page loaded successfully');

    // Step 2: Take screenshot
    const screenshotPath = path.join(__dirname, '.playwright-mcp/feature-46-strategies-page.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.log(`   Screenshot saved to: ${screenshotPath}`);

    // Step 3: Verify page title "Trading Strategies"
    console.log('\n2. Checking for page title "Trading Strategies"...');
    const titleElement = await page.locator('h1:has-text("Trading Strategies")').first();
    const titleVisible = await titleElement.isVisible({ timeout: 5000 }).catch(() => false);

    if (titleVisible) {
      results.checks.push({ name: 'Page title visible', passed: true });
      console.log('   PASS: "Trading Strategies" title is visible');
    } else {
      results.checks.push({ name: 'Page title visible', passed: false });
      results.passed = false;
      console.log('   FAIL: "Trading Strategies" title not found');
    }

    // Step 4: Verify "Create New Strategy" button
    console.log('\n3. Checking for "Create New Strategy" button...');
    const createButton = await page.locator('button:has-text("Create New Strategy"), a:has-text("Create New Strategy")').first();
    const buttonVisible = await createButton.isVisible({ timeout: 5000 }).catch(() => false);

    if (buttonVisible) {
      results.checks.push({ name: 'Create New Strategy button visible', passed: true });
      console.log('   PASS: "Create New Strategy" button is visible');
    } else {
      results.checks.push({ name: 'Create New Strategy button visible', passed: false });
      results.passed = false;
      console.log('   FAIL: "Create New Strategy" button not found');
    }

    // Step 5: Verify list area (empty state or strategies list)
    console.log('\n4. Checking for list area (empty state or strategies list)...');

    // Check for empty state message
    const emptyState = await page.locator('text="No Strategies Yet"').first();
    const emptyStateVisible = await emptyState.isVisible({ timeout: 3000 }).catch(() => false);

    // Check for strategies cards
    const strategiesCards = await page.locator('[class*="Card"], .grid.gap-4 > div').count();

    if (emptyStateVisible) {
      results.checks.push({ name: 'List area visible (empty state)', passed: true });
      console.log('   PASS: Empty state with "No Strategies Yet" message is visible');
    } else if (strategiesCards > 0) {
      results.checks.push({ name: 'List area visible (strategies list)', passed: true });
      console.log(`   PASS: Strategies list is visible (${strategiesCards} items found)`);
    } else {
      // Check if loading or error state
      const loading = await page.locator('.animate-spin').isVisible().catch(() => false);
      const errorMsg = await page.locator('text="Failed to load"').isVisible().catch(() => false);

      if (loading) {
        results.checks.push({ name: 'List area visible', passed: false, note: 'Still loading' });
        results.passed = false;
        console.log('   FAIL: Page still loading');
      } else if (errorMsg) {
        results.checks.push({ name: 'List area visible', passed: false, note: 'Error state' });
        results.passed = false;
        console.log('   FAIL: Error state displayed');
      } else {
        results.checks.push({ name: 'List area visible', passed: false });
        results.passed = false;
        console.log('   FAIL: Neither empty state nor strategies list found');
      }
    }

    // Get accessibility snapshot
    console.log('\n5. Getting accessibility tree snapshot...');
    try {
      const ariaSnapshot = await page.locator('body').ariaSnapshot();
      console.log('   Accessibility snapshot captured');
      console.log('\n   Key elements found:');
      if (ariaSnapshot.includes('Trading Strategies')) console.log('   - "Trading Strategies" heading');
      if (ariaSnapshot.includes('Create New Strategy')) console.log('   - "Create New Strategy" button/link');
    } catch (e) {
      console.log('   Note: Accessibility snapshot API not available in this Playwright version');
    }

    // Summary
    console.log('\n' + '='.repeat(50));
    console.log('VERIFICATION SUMMARY');
    console.log('='.repeat(50));

    results.checks.forEach(check => {
      const status = check.passed ? 'PASS' : 'FAIL';
      const note = check.note ? ` (${check.note})` : '';
      console.log(`  [${status}] ${check.name}${note}`);
    });

    console.log('\n' + '='.repeat(50));
    if (results.passed) {
      console.log('FEATURE #46: PASSES');
    } else {
      console.log('FEATURE #46: FAILS');
    }
    console.log('='.repeat(50));

  } catch (error) {
    console.error('\nError during verification:', error.message);
    results.passed = false;
  } finally {
    await browser.close();
  }

  return results;
}

// Run the verification
verifyFeature46().then(results => {
  process.exit(results.passed ? 0 : 1);
}).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
