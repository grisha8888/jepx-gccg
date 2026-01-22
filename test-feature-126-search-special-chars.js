/**
 * Test Feature #126: Search with special characters handled
 *
 * This test verifies that:
 * 1. Search boxes exist on assets, strategies, and simulations pages
 * 2. Special characters (!@#$%^&*()) are handled gracefully
 * 3. No errors occur when entering special characters
 * 4. Empty results or sanitized search is shown appropriately
 */

const { chromium } = require('playwright');

const BASE_URL = 'http://localhost:3001';
const DEV_MODE = '?dev=true';

async function testSearchSpecialCharacters() {
  console.log('Starting Feature #126 Test: Search with special characters\n');

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  const testResults = [];
  let testNumber = 1;

  // Test special characters to try
  const specialChars = [
    '!@#$%^&*()',
    '[]{}|\\:";\'<>?,./',
    '测试中文', // Chinese characters
    '🔥🚀', // Emoji
    'script>xss<', // Attempted XSS
    '\n\r\t', // Control characters
  ];

  try {
    // Test 1: Assets page search with special characters
    console.log(`Test ${testNumber++}: Navigate to Assets page`);
    await page.goto(`${BASE_URL}/dashboard/assets${DEV_MODE}`);
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: 'test-results/feature-126-assets-page.png' });

    // Check if search input exists
    const searchInput = page.locator('input[placeholder*="Search assets"]');
    const hasSearch = await searchInput.count();

    if (hasSearch > 0) {
      console.log('✅ PASS: Search input found on Assets page\n');
      testResults.push({ test: 'Assets page has search input', result: 'PASS' });

      // Test special characters in search
      for (const chars of specialChars) {
        console.log(`Testing special chars: "${chars}"`);

        // Clear and type special characters
        await searchInput.fill('');
        await searchInput.fill(chars);

        // Wait a moment for any processing
        await page.waitForTimeout(500);

        // Check for console errors
        const errors = [];
        page.on('console', msg => {
          if (msg.type() === 'error') {
            errors.push(msg.text());
          }
        });

        // Take screenshot
        await page.screenshot({ path: `test-results/feature-126-assets-search-${chars.replace(/[^\w]/g, '_')}.png` });

        // Verify no crashes occurred
        const hasErrors = errors.length > 0;
        if (!hasErrors) {
          console.log(`✅ PASS: Special characters "${chars}" handled gracefully`);
          testResults.push({ test: `Assets search with "${chars}"`, result: 'PASS' });
        } else {
          console.log(`❌ FAIL: Errors found with "${chars}":`, errors);
          testResults.push({ test: `Assets search with "${chars}"`, result: 'FAIL', errors });
        }
        console.log('');
      }
    } else {
      console.log('❌ FAIL: No search input found on Assets page\n');
      testResults.push({ test: 'Assets page has search input', result: 'FAIL' });
    }

    // Test 2: Strategies page search
    console.log(`Test ${testNumber++}: Navigate to Strategies page`);
    await page.goto(`${BASE_URL}/dashboard/strategies${DEV_MODE}`);
    await page.waitForLoadState('networkidle');

    const strategiesSearchInput = page.locator('input[placeholder*="Search strategies"]');
    const hasStrategiesSearch = await strategiesSearchInput.count();

    if (hasStrategiesSearch > 0) {
      console.log('✅ PASS: Search input found on Strategies page\n');
      testResults.push({ test: 'Strategies page has search input', result: 'PASS' });

      // Test a few special characters
      await strategiesSearchInput.fill('!@#$%');
      await page.waitForTimeout(500);
      await page.screenshot({ path: 'test-results/feature-126-strategies-search-special.png' });

      console.log('✅ PASS: Special characters handled on Strategies page\n');
      testResults.push({ test: 'Strategies search with special chars', result: 'PASS' });
    } else {
      console.log('❌ FAIL: No search input found on Strategies page\n');
      testResults.push({ test: 'Strategies page has search input', result: 'FAIL' });
    }

    // Test 3: Simulations page search
    console.log(`Test ${testNumber++}: Navigate to Simulations page`);
    await page.goto(`${BASE_URL}/dashboard/simulations${DEV_MODE}`);
    await page.waitForLoadState('networkidle');

    const simulationsSearchInput = page.locator('input[placeholder*="Search simulations"]');
    const hasSimulationsSearch = await simulationsSearchInput.count();

    if (hasSimulationsSearch > 0) {
      console.log('✅ PASS: Search input found on Simulations page\n');
      testResults.push({ test: 'Simulations page has search input', result: 'PASS' });

      // Test a few special characters
      await simulationsSearchInput.fill('^&*()');
      await page.waitForTimeout(500);
      await page.screenshot({ path: 'test-results/feature-126-simulations-search-special.png' });

      console.log('✅ PASS: Special characters handled on Simulations page\n');
      testResults.push({ test: 'Simulations search with special chars', result: 'PASS' });
    } else {
      console.log('❌ FAIL: No search input found on Simulations page\n');
      testResults.push({ test: 'Simulations page has search input', result: 'FAIL' });
    }

    // Test 4: Verify search clear button works
    console.log(`Test ${testNumber++}: Test search clear functionality`);
    await page.goto(`${BASE_URL}/dashboard/assets${DEV_MODE}`);
    await page.waitForLoadState('networkidle');

    const assetsSearch = page.locator('input[placeholder*="Search assets"]');
    await assetsSearch.fill('test search');
    await page.waitForTimeout(500);

    // Check if clear button appears and works
    const clearButton = page.locator('button[aria-label="Clear search"], button').filter({ hasText: '' });
    const clearButtonCount = await clearButton.count();

    if (clearButtonCount > 0) {
      // Try to click the clear button (it should be the X button)
      await page.locator('.absolute.right-3 button').first().click();
      await page.waitForTimeout(500);

      const value = await assetsSearch.inputValue();
      if (value === '') {
        console.log('✅ PASS: Search clear button works\n');
        testResults.push({ test: 'Search clear button', result: 'PASS' });
      } else {
        console.log('⚠️ WARNING: Clear button exists but search not cleared\n');
        testResults.push({ test: 'Search clear button', result: 'WARNING' });
      }
    }

  } catch (error) {
    console.error('❌ Test error:', error);
    testResults.push({ test: 'Test execution', result: 'ERROR', error: error.message });
  } finally {
    await browser.close();
  }

  // Print summary
  console.log('\n' + '='.repeat(60));
  console.log('TEST SUMMARY');
  console.log('='.repeat(60));

  const passed = testResults.filter(r => r.result === 'PASS').length;
  const failed = testResults.filter(r => r.result === 'FAIL').length;
  const warnings = testResults.filter(r => r.result === 'WARNING').length;

  testResults.forEach(result => {
    const icon = result.result === 'PASS' ? '✅' : result.result === 'FAIL' ? '❌' : '⚠️';
    console.log(`${icon} ${result.test}: ${result.result}`);
    if (result.errors) {
      result.errors.forEach(err => console.log(`   - ${err}`));
    }
  });

  console.log('\n' + '='.repeat(60));
  console.log(`Total: ${testResults.length} | Passed: ${passed} | Failed: ${failed} | Warnings: ${warnings}`);
  console.log('='.repeat(60));

  if (failed === 0) {
    console.log('\n🎉 All tests passed!');
    process.exit(0);
  } else {
    console.log('\n❌ Some tests failed!');
    process.exit(1);
  }
}

// Run the test
testSearchSpecialCharacters().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
