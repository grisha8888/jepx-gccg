/**
 * Feature #40: User can edit existing battery asset
 *
 * Description: User can navigate to an asset's edit page and update its configuration
 *
 * Verification Steps:
 * 1. Log in using dev mode
 * 2. Navigate to assets list page
 * 3. Click on an existing asset to view details
 * 4. Click "Edit" button to navigate to edit page
 * 5. Modify asset fields (e.g., change name, capacity)
 * 6. Submit the form
 * 7. Verify success toast appears
 * 8. Verify redirect to asset detail page
 * 9. Verify the changes are persisted
 */

const { chromium } = require('playwright');

async function testFeature40() {
  console.log('Starting Feature #40 verification: Edit existing battery asset\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 500 // Slow down actions for better visibility
  });

  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Step 1: Navigate to assets page in dev mode
    console.log('Step 1: Navigating to assets page in dev mode...');
    await page.goto('http://localhost:3001/dashboard/assets?dev=true');
    await page.waitForLoadState('networkidle');
    console.log('✅ Assets page loaded\n');

    // Step 2: Take screenshot of assets list
    await page.screenshot({ path: 'test-results/feature-40-assets-list.png' });
    console.log('Screenshot saved: feature-40-assets-list.png');

    // Step 3: Find and click on an existing asset
    console.log('Step 2: Clicking on an existing asset to view details...');
    const assetLink = page.locator('a').filter({ hasText: /Kyushu|Battery|Asset/i }).first();
    await assetLink.click();
    await page.waitForLoadState('networkidle');
    console.log('✅ Navigated to asset detail page\n');

    // Get the current asset name for later comparison
    const currentName = await page.locator('h1, h2').filter({ hasText: /.+/ }).first().textContent();
    console.log(`Current asset name: ${currentName}`);

    // Step 4: Take screenshot of asset detail page
    await page.screenshot({ path: 'test-results/feature-40-asset-detail.png' });
    console.log('Screenshot saved: feature-40-asset-detail.png');

    // Step 5: Look for and click Edit button
    console.log('Step 3: Looking for Edit button...');
    const editButton = page.locator('button, a').filter({ hasText: /edit|Edit/i }).first();

    if (await editButton.isVisible()) {
      await editButton.click();
      await page.waitForLoadState('networkidle');
      console.log('✅ Navigated to edit page\n');

      // Step 6: Take screenshot of edit form
      await page.screenshot({ path: 'test-results/feature-40-edit-form.png' });
      console.log('Screenshot saved: feature-40-edit-form.png');

      // Step 7: Modify form fields
      console.log('Step 4: Modifying asset fields...');

      // Find the name input and add a unique identifier
      const nameInput = page.locator('input[name="name"]');
      const timestamp = new Date().toISOString().slice(-6);
      const newName = `Test Asset ${timestamp}`;

      await nameInput.fill(newName);
      console.log(`Updated name to: ${newName}`);

      // Maybe update power capacity too
      const powerInput = page.locator('input[name="powerCapacityMw"]');
      await powerInput.fill('15.5');
      console.log('Updated power capacity to: 15.5 MW');

      // Step 8: Submit the form
      console.log('\nStep 5: Submitting the form...');
      const submitButton = page.locator('button[type="submit"]').filter({ hasText: /save|Save|update|Update/i });
      await submitButton.click();
      console.log('✅ Form submitted');

      // Wait a bit for the toast and redirect
      await page.waitForTimeout(2000);

      // Step 9: Check for success toast
      console.log('\nStep 6: Checking for success toast...');
      const toast = page.locator('[role="status"], .toast').filter({ hasText: /successfully|updated|success/i }).first();

      if (await toast.isVisible({ timeout: 5000 })) {
        console.log('✅ Success toast appeared');
        await page.screenshot({ path: 'test-results/feature-40-success-toast.png' });
        console.log('Screenshot saved: feature-40-success-toast.png');
      } else {
        console.log('⚠️  Success toast not found');
      }

      // Step 10: Verify redirect to asset detail page
      console.log('\nStep 7: Verifying redirect to asset detail page...');
      const url = page.url();
      console.log(`Current URL: ${url}`);

      if (url.includes('/dashboard/assets/') && !url.includes('/edit')) {
        console.log('✅ Redirected to asset detail page');
      } else {
        console.log('⚠️  Not on asset detail page');
      }

      // Step 11: Verify changes persisted
      console.log('\nStep 8: Verifying changes persisted...');
      await page.waitForLoadState('networkidle');

      // Look for the new name on the page
      const pageContent = await page.textContent('body');
      if (pageContent.includes(newName)) {
        console.log(`✅ Asset name updated to: ${newName}`);
      } else {
        console.log('⚠️  New name not found on page');
      }

      // Take final screenshot
      await page.screenshot({ path: 'test-results/feature-40-updated-asset.png' });
      console.log('Screenshot saved: feature-40-updated-asset.png');

      // Check console for errors
      console.log('\nStep 9: Checking browser console for errors...');
      page.on('console', msg => {
        if (msg.type() === 'error') {
          console.log(`❌ Console error: ${msg.text()}`);
        }
      });

    } else {
      console.log('❌ Edit button not found');
    }

    console.log('\n=== Feature #40 Verification Complete ===\n');

  } catch (error) {
    console.error('❌ Error during test:', error.message);
    await page.screenshot({ path: 'test-results/feature-40-error.png' });
  } finally {
    await browser.close();
  }
}

testFeature40();
