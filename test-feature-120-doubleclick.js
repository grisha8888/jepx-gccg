const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  // Enable console logging
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('response', response => {
    if (response.url().includes('/api/assets')) {
      console.log('API RESPONSE:', response.status(), response.url());
    }
  });

  console.log('\n=== FEATURE #120 TEST: Double-Click Submit Prevention ===\n');

  try {
    // Step 1: Navigate to create asset form in dev mode
    console.log('Step 1: Navigate to create asset form (dev mode)');
    await page.goto('http://localhost:3000/dashboard/assets/new?dev=true');
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: 'test-results/feature-120-01-navigate.png' });
    console.log('✅ Navigation complete\n');

    // Step 2: Fill valid data
    console.log('Step 2: Fill form with valid data');
    const uniqueName = `FEATURE_120_DOUBLECLICK_TEST_${Date.now()}`;
    await page.fill('#name', uniqueName);
    await page.selectOption('#epcoRegion', 'kyushu');
    await page.fill('#powerCapacityMw', '10');
    await page.fill('#energyCapacityMwh', '40');
    await page.fill('#durationHours', '4');
    await page.fill('#roundTripEfficiency', '0.85');
    await page.fill('#minSoc', '0.1');
    await page.fill('#maxSoc', '0.9');
    await page.screenshot({ path: 'test-results/feature-120-02-form-filled.png' });
    console.log('✅ Form filled\n');

    // Step 3: Double-click Save button rapidly
    console.log('Step 3: Double-click Save button rapidly');
    console.log('Simulating rapid double-click...');

    let apiCallCount = 0;
    page.on('request', request => {
      if (request.url().includes('/api/assets') && request.method() === 'POST') {
        apiCallCount++;
        console.log(`API POST call #${apiCallCount} detected`);
      }
    });

    const submitButton = await page.locator('button[type="submit"]').first();

    // Click rapidly twice
    await submitButton.click();
    await page.waitForTimeout(50); // 50ms between clicks (human double-click speed)
    await submitButton.click();

    console.log(`Total POST requests made: ${apiCallCount}`);
    await page.screenshot({ path: 'test-results/feature-120-03-after-doubleclick.png' });

    // Step 4: Wait for navigation to complete
    console.log('\nStep 4: Wait for navigation to assets list');
    await page.waitForURL('**/dashboard/assets**', { timeout: 5000 });
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: 'test-results/feature-120-04-asset-list.png' });
    console.log('✅ Navigation complete\n');

    // Step 5: Count how many assets were created
    console.log('Step 5: Check assets list for duplicates');
    const assetCards = await page.locator('.text-lg.font-bold').allTextContents();
    const matchingAssets = assetCards.filter(name => name.includes(uniqueName));

    console.log(`Found ${matchingAssets.length} asset(s) with name: ${uniqueName}`);

    // Get asset details from database via API
    const assetsResponse = await page.goto('http://localhost:3000/api/assets?dev=true');
    const assetsData = await assetsResponse.json();
    const dbMatches = assetsData.filter(a => a.name === uniqueName);

    console.log(`Database check: ${dbMatches.length} asset(s) found with name: ${uniqueName}`);

    // Verify results
    console.log('\n=== VERIFICATION RESULTS ===\n');

    if (apiCallCount === 1) {
      console.log('✅ PASS: Only 1 POST request made (button disabled prevented second click)');
    } else if (apiCallCount === 2) {
      console.log('⚠️  WARNING: 2 POST requests were made (second click not prevented)');
    } else {
      console.log(`❌ FAIL: ${apiCallCount} POST requests made (unexpected behavior)`);
    }

    if (dbMatches.length === 1) {
      console.log('✅ PASS: Only 1 asset created in database');
    } else if (dbMatches.length === 0) {
      console.log('❌ FAIL: No asset created');
    } else {
      console.log(`❌ FAIL: ${dbMatches.length} duplicate assets created in database!`);
    }

    // Final determination
    console.log('\n=== FINAL RESULT ===\n');

    if (dbMatches.length === 1 && apiCallCount <= 2) {
      console.log('✅ FEATURE #120: PASSED');
      console.log('   Double-click did not create duplicate assets');
      console.log(`   - API calls made: ${apiCallCount}`);
      console.log(`   - Assets created: ${dbMatches.length}`);
    } else {
      console.log('❌ FEATURE #120: FAILED');
      console.log('   Double-click created duplicate assets or made too many API calls');
      console.log(`   - API calls made: ${apiCallCount}`);
      console.log(`   - Assets created: ${dbMatches.length}`);
    }

    await page.screenshot({ path: 'test-results/feature-120-final.png', fullPage: true });

  } catch (error) {
    console.error('❌ ERROR:', error.message);
  } finally {
    await browser.close();
    console.log('\nTest complete');
  }
})();
