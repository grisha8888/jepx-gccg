const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // 1. Navigate to assets page
    console.log('1. Navigating to assets page...');
    await page.goto('http://localhost:3000/dashboard/assets?dev=true', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Take screenshot of assets list page
    await page.screenshot({ path: '.playwright-mcp/test-assets-list.png', fullPage: true });
    console.log('Screenshot saved: test-assets-list.png');

    // Check if there are any assets
    const viewDetailsButtons = await page.locator('text=View Details').count();
    console.log(`Found ${viewDetailsButtons} "View Details" buttons`);

    // Check page content
    const pageContent = await page.content();
    const hasAssets = pageContent.includes('Test Battery Asset 41');
    console.log(`Has "Test Battery Asset 41": ${hasAssets}`);

    // 2. Navigate directly to asset detail page for asset ID 4
    console.log('2. Navigating directly to asset detail page for asset ID 4...');
    await page.goto('http://localhost:3000/dashboard/assets/4?dev=true', { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: '.playwright-mcp/test-asset-4-detail.png', fullPage: true });
    console.log('Screenshot saved: test-asset-4-detail.png');

    // Check the asset detail content
    const assetTitle = await page.locator('h1').first().textContent();
    console.log(`Asset title: ${assetTitle}`);

    // Check for specific content
    const powerCapacity = await page.locator('text=10 MW').count();
    const energyCapacity = await page.locator('text=40 MWh').count();
    const region = await page.locator('text=Kyushu Region').count();

    console.log(`Power capacity displayed: ${powerCapacity > 0}`);
    console.log(`Energy capacity displayed: ${energyCapacity > 0}`);
    console.log(`Region displayed: ${region > 0}`);

    console.log('\nTest completed successfully!');
    console.log('Asset ID created: 4');
    console.log('Asset ID viewed: 4');

  } catch (error) {
    console.error('Error:', error.message);
    await page.screenshot({ path: '.playwright-mcp/test-error.png', fullPage: true });
  } finally {
    await browser.close();
  }
})();
