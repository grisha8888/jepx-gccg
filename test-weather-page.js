const { chromium } = require('playwright');

async function testWeatherPage() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Navigate to the weather page with dev mode
    console.log('Navigating to http://localhost:3000/dashboard/weather?dev=true');
    await page.goto('http://localhost:3000/dashboard/weather?dev=true', {
      waitUntil: 'networkidle',
      timeout: 30000
    });

    // Wait a bit for any dynamic content to load
    await page.waitForTimeout(2000);

    // Take a screenshot
    const screenshotPath = '/Users/nvb/git/shadow-trading-poc/.playwright-mcp/feature-34-weather-page.png';
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.log(`Screenshot saved to: ${screenshotPath}`);

    // Get the accessibility snapshot
    console.log('\n=== ACCESSIBILITY SNAPSHOT ===\n');
    const accessibilitySnapshot = await page.accessibility.snapshot();
    console.log(JSON.stringify(accessibilitySnapshot, null, 2));

    // Also get the page title and URL
    console.log('\n=== PAGE INFO ===');
    console.log('Title:', await page.title());
    console.log('URL:', page.url());

    // Check for city selector element
    console.log('\n=== CITY SELECTOR CHECK ===');
    const citySelector = await page.$('[data-testid="city-selector"], select, [role="combobox"], [role="listbox"]');
    if (citySelector) {
      console.log('City selector element found!');
      const selectorText = await citySelector.textContent();
      console.log('Selector content:', selectorText);
    } else {
      // Try to find any select-like elements
      const selects = await page.$$('select');
      const comboboxes = await page.$$('[role="combobox"]');
      console.log(`Found ${selects.length} select elements`);
      console.log(`Found ${comboboxes.length} combobox elements`);
    }

    // Get page content summary
    console.log('\n=== PAGE ELEMENTS SUMMARY ===');
    const headings = await page.$$eval('h1, h2, h3', els => els.map(e => ({ tag: e.tagName, text: e.textContent.trim() })));
    console.log('Headings:', JSON.stringify(headings, null, 2));

    const buttons = await page.$$eval('button', els => els.map(e => e.textContent.trim()).filter(t => t));
    console.log('Buttons:', buttons);

  } catch (error) {
    console.error('Error:', error.message);

    // Take error screenshot
    try {
      await page.screenshot({ path: '/Users/nvb/git/shadow-trading-poc/.playwright-mcp/feature-34-error.png', fullPage: true });
      console.log('Error screenshot saved');
    } catch (e) {
      console.log('Could not save error screenshot');
    }
  } finally {
    await browser.close();
  }
}

testWeatherPage();
