/**
 * Test Feature #36: User can edit battery asset
 *
 * This test verifies:
 * 1. Navigate to an asset detail page
 * 2. Click the Edit button
 * 3. Verify the edit page loads with pre-populated data
 * 4. Modify an asset field
 * 5. Save changes
 * 6. Verify the changes are persisted
 */

const { chromium } = require('playwright');

async function testEditAsset() {
  console.log('Starting Feature #36 test: Edit battery asset');

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Navigate to assets list in dev mode
    console.log('Step 1: Navigate to assets list');
    await page.goto('http://localhost:3001/dashboard/assets?dev=true');
    await page.waitForLoadState('networkidle');

    // Wait for assets to load
    await page.waitForTimeout(1000);

    // Get the first asset (exclude the "new" link and "create" links)
    console.log('Step 2: Find an asset to edit');
    const assetCards = page.locator('a[href*="/dashboard/assets/"]').filter({
      hasNot: page.locator('text=/Create|New/')
    });

    const count = await assetCards.count();
    console.log(`Found ${count} asset cards`);

    if (count === 0) {
      throw new Error('No assets found to edit. Please create an asset first.');
    }

    const assetHref = await assetCards.first().getAttribute('href');
    const assetId = assetHref.split('/').pop().split('?')[0];
    console.log(`Found asset ID: ${assetId}`);

    // Navigate to asset detail page
    console.log('Step 3: Navigate to asset detail page');
    await page.goto(`http://localhost:3001/dashboard/assets/${assetId}?dev=true`);
    await page.waitForLoadState('networkidle');

    // Take screenshot of detail page
    await page.screenshot({
      path: 'test-results/feature-36-asset-detail.png',
      fullPage: true
    });

    // Take screenshot before clicking edit
    await page.screenshot({
      path: 'test-results/feature-36-before-edit-click.png',
      fullPage: true
    });

    // Click the Edit button
    console.log('Step 4: Click Edit button');

    // Look for the Edit link specifically
    const editLink = page.locator('a[href*="/edit"]');

    const editCount = await editLink.count();
    console.log(`Found ${editCount} edit links`);

    if (editCount === 0) {
      // Take screenshot and dump page content for debugging
      console.log('Edit button not found. Page HTML:');
      const content = await page.content();
      console.log(content.substring(0, 5000));
      throw new Error('Edit button not found on asset detail page');
    }

    // Get the href to verify it's correct
    const editHref = await editLink.first().getAttribute('href');
    console.log(`Edit link href: ${editHref}`);

    await editLink.first().click();
    await page.waitForLoadState('networkidle');

    // Verify we're on the edit page
    const currentUrl = page.url();
    console.log(`Current URL: ${currentUrl}`);

    if (!currentUrl.includes('/edit')) {
      throw new Error('Did not navigate to edit page');
    }

    // Take screenshot of edit page
    await page.screenshot({
      path: 'test-results/feature-36-edit-page-loaded.png',
      fullPage: true
    });

    // Verify form is pre-populated
    console.log('Step 5: Verify form is pre-populated with existing data');

    const nameInput = page.locator('input[name="name"]');
    const nameValue = await nameInput.inputValue();

    if (!nameValue) {
      throw new Error('Name input is empty - form not pre-populated');
    }

    console.log(`Asset name in form: "${nameValue}"`);

    // Generate a unique test name
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const newAssetName = `TEST_36_EDIT_${timestamp}`;

    console.log(`Step 6: Modify asset name to: ${newAssetName}`);

    // Clear and enter new name
    await nameInput.clear();
    await nameInput.fill(newAssetName);

    // Take screenshot showing modified form
    await page.screenshot({
      path: 'test-results/feature-36-form-modified.png',
      fullPage: true
    });

    // Submit the form
    console.log('Step 7: Save changes');

    const saveButton = page.locator('button[type="submit"]', { hasText: /Save Changes|Update/ });

    // Wait for button to be enabled
    await saveButton.click();
    await page.waitForLoadState('networkidle');

    // Wait a moment for any toast notifications
    await page.waitForTimeout(2000);

    // Take screenshot after save
    await page.screenshot({
      path: 'test-results/feature-36-after-save.png',
      fullPage: true
    });

    // Verify we're redirected back to detail page
    const finalUrl = page.url();
    console.log(`Final URL: ${finalUrl}`);

    if (!finalUrl.includes(`/dashboard/assets/${assetId}`) || finalUrl.includes('/edit')) {
      throw new Error('Not redirected to detail page after save');
    }

    // Verify the changes are reflected on the detail page
    console.log('Step 8: Verify changes are persisted');

    const assetNameOnDetail = await page.locator('h1').first().textContent();

    if (!assetNameOnDetail.includes(newAssetName)) {
      throw new Error(`Asset name not updated on detail page. Expected "${newAssetName}" but got "${assetNameOnDetail}"`);
    }

    console.log(`✅ Asset name updated to: "${assetNameOnDetail.trim()}"`);

    // Take final screenshot
    await page.screenshot({
      path: 'test-results/feature-36-verification-success.png',
      fullPage: true
    });

    console.log('\n✅ Feature #36 test PASSED: User can edit battery asset');
    console.log(`   - Edit button navigates to edit page`);
    console.log(`   - Form is pre-populated with existing data`);
    console.log(`   - Changes can be saved`);
    console.log(`   - Changes are persisted and reflected on detail page`);

    return true;

  } catch (error) {
    console.error('\n❌ Feature #36 test FAILED:', error.message);

    // Take error screenshot
    await page.screenshot({
      path: 'test-results/feature-36-error.png',
      fullPage: true
    });

    throw error;
  } finally {
    await browser.close();
  }
}

// Run the test
testEditAsset()
  .then(() => {
    console.log('\nTest completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\nTest failed:', error);
    process.exit(1);
  });
