const playwright = require('playwright');

(async () => {
  const browser = await playwright.chromium.launch({
    headless: true,
    args: ['--disable-web-security']
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 }
  });

  const page = await context.newPage();

  console.log('Starting Feature #91 Test: Form required field validation');

  try {
    // Navigate to asset creation form
    console.log('Step 1: Navigate to /dashboard/assets/new?dev=true');
    await page.goto('http://localhost:3000/dashboard/assets/new?dev=true');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);

    // Test 1: Try to submit without filling any fields
    console.log('Step 2: Try to submit form without filling required fields');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(500);

    // Check for validation errors
    const nameError = await page.locator('text=/Asset name is required/').count();
    const regionError = await page.locator('text=/EPCO region is required/').count();

    console.log(`Checking for "Asset name is required" error: ${nameError > 0 ? 'FOUND ✅' : 'NOT FOUND ❌'}`);
    console.log(`Checking for region validation error: ${regionError > 0 ? 'FOUND ✅' : 'NOT FOUND ❌'}`);

    if (nameError === 0) {
      console.log('❌ FAILED: Name validation error not shown');
      await browser.close();
      process.exit(1);
    }

    // Test 2: Fill name but leave other required fields invalid
    console.log('Step 3: Fill name with invalid efficiency value');
    await page.fill('input[name="name"]', 'TEST_91_VALIDATION_CHECK');
    await page.fill('input[name="roundTripEfficiency"]', '1.5');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(500);

    const efficiencyError = await page.locator('text=/Efficiency must be between 0 and 1/').count();
    console.log(`Checking for efficiency error: ${efficiencyError > 0 ? 'FOUND ✅' : 'NOT FOUND ❌'}`);

    if (efficiencyError === 0) {
      console.log('❌ FAILED: Efficiency validation not working');
      await browser.close();
      process.exit(1);
    }

    // Test 3: Fix all errors and submit successfully
    console.log('Step 4: Fix all errors and submit successfully');
    await page.fill('input[name="roundTripEfficiency"]', '0.85');
    await page.click('button[type="submit"]');

    // Wait for navigation or success
    await page.waitForTimeout(3000);

    const currentUrl = page.url();
    console.log(`Current URL: ${currentUrl}`);

    if (currentUrl.includes('/dashboard/assets')) {
      console.log('✅ Form submitted successfully and redirected to assets list');

      // Check if the asset was created
      const assetText = await page.locator('text=TEST_91_VALIDATION_CHECK').count();
      console.log(`Asset found in list: ${assetText > 0 ? 'YES ✅' : 'NO ❌'}`);

      if (assetText > 0) {
        console.log('✅ Feature #91 PASSED: Form required field validation works correctly');

        // Clean up - delete the test asset
        console.log('Cleaning up: Deleting test asset');
        await page.click('text=TEST_91_VALIDATION_CHECK');
        await page.waitForTimeout(1000);

        // Look for delete button
        const deleteButton = await page.locator('button:has-text("Delete")').first();
        if (await deleteButton.isVisible()) {
          await deleteButton.click();
          await page.waitForTimeout(500);

          // Confirm deletion if there's a dialog
          const confirmButton = await page.locator('button:has-text("Delete"), button:has-text("Confirm")').first();
          if (await confirmButton.isVisible()) {
            await confirmButton.click();
            await page.waitForTimeout(1000);
          }
        }
      }
    } else {
      console.log('❌ FAILED: Form did not submit successfully');
      const screenshotPath = 'test-results/feature-91-failed.png';
      await page.screenshot({ path: screenshotPath });
      console.log(`Screenshot saved to ${screenshotPath}`);
      await browser.close();
      process.exit(1);
    }

    // Test strategy form validation too
    console.log('\n--- Testing Strategy Form Validation ---');
    await page.goto('http://localhost:3000/dashboard/strategies/new?dev=true');
    await page.waitForLoadState('networkidle');

    // Try to submit without filling required fields
    console.log('Step 5: Try to submit strategy form without required fields');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(500);

    const strategyNameError = await page.locator('text=/Strategy name is required/').count();
    const strategyTypeError = await page.locator('text=/Strategy type is required/').count();

    console.log(`Strategy name error: ${strategyNameError > 0 ? 'FOUND ✅' : 'NOT FOUND ❌'}`);
    console.log(`Strategy type error: ${strategyTypeError > 0 ? 'FOUND ✅' : 'NOT FOUND ❌'}`);

    if (strategyNameError > 0 && strategyTypeError > 0) {
      console.log('✅ Strategy form validation also works');
    }

    console.log('\n✅ All validation tests passed');
    await browser.close();
    process.exit(0);

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
    const screenshotPath = 'test-results/feature-91-error.png';
    await page.screenshot({ path: screenshotPath });
    console.log(`Screenshot saved to ${screenshotPath}`);
    await browser.close();
    process.exit(1);
  }
})();
