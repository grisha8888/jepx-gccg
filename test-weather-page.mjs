import { chromium } from 'playwright';

async function testWeatherPage() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Navigate to the weather page with dev mode
    console.log('Navigating to http://localhost:3000/dashboard/weather?dev=true');
    await page.goto('http://localhost:3000/dashboard/weather?dev=true', {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });

    // Wait a bit for any dynamic content to load
    console.log('Page loaded, waiting for content...');
    await page.waitForTimeout(3000);

    // Take a screenshot
    const screenshotPath = '/Users/nvb/git/shadow-trading-poc/.playwright-mcp/feature-34-weather-page.png';
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.log(`Screenshot saved to: ${screenshotPath}`);

    // Also get the page title and URL
    console.log('\n=== PAGE INFO ===');
    console.log('Title:', await page.title());
    console.log('URL:', page.url());

    // Get ARIA snapshot using Playwright's locator ariaSnapshot
    console.log('\n=== ARIA/ACCESSIBILITY SNAPSHOT ===');
    try {
      // Use the newer ariaSnapshot API
      const ariaSnapshot = await page.locator('body').ariaSnapshot();
      console.log(ariaSnapshot);
    } catch (e) {
      console.log('ariaSnapshot not available, using alternative...');
      // Fallback: Get page structure through evaluation
      const pageStructure = await page.evaluate(() => {
        function getAccessibleInfo(element, depth = 0) {
          if (depth > 10) return null;

          const result = {};
          const tag = element.tagName?.toLowerCase();

          // Skip invisible or script elements
          if (!tag || tag === 'script' || tag === 'style' || tag === 'noscript') return null;

          const role = element.getAttribute('role');
          const ariaLabel = element.getAttribute('aria-label');
          const text = element.textContent?.trim();

          result.tag = tag;
          if (role) result.role = role;
          if (ariaLabel) result.ariaLabel = ariaLabel;

          // For interactive elements, get more details
          if (['button', 'a', 'input', 'select', 'h1', 'h2', 'h3', 'h4'].includes(tag)) {
            if (text && text.length < 100) result.text = text.substring(0, 100);
            if (element.type) result.type = element.type;
            if (element.href) result.href = element.href;
            if (element.name) result.name = element.name;
            if (element.placeholder) result.placeholder = element.placeholder;
          }

          // Get children
          const children = Array.from(element.children)
            .map(child => getAccessibleInfo(child, depth + 1))
            .filter(Boolean);

          if (children.length > 0) result.children = children;

          return result;
        }

        return getAccessibleInfo(document.body);
      });
      console.log(JSON.stringify(pageStructure, null, 2));
    }

    // Check for city selector element
    console.log('\n=== CITY SELECTOR CHECK ===');

    // Look for city buttons (multi-select style)
    const cityButtons = await page.$$eval('button', buttons =>
      buttons
        .filter(b => {
          const text = b.textContent.trim();
          // Common Japanese city names
          return ['Sapporo', 'Sendai', 'Tokyo', 'Nagoya', 'Kanazawa', 'Osaka', 'Hiroshima', 'Matsuyama', 'Fukuoka'].some(city => text.includes(city));
        })
        .map(b => ({
          text: b.textContent.trim(),
          isSelected: b.classList.contains('bg-primary') || b.getAttribute('data-state') === 'on' || b.getAttribute('aria-pressed') === 'true'
        }))
    );

    if (cityButtons.length > 0) {
      console.log('City selector found! Using button-based multi-select:');
      cityButtons.forEach(city => {
        console.log(`  - ${city.text}: ${city.isSelected ? 'SELECTED' : 'not selected'}`);
      });
    } else {
      const selects = await page.$$('select');
      const comboboxes = await page.$$('[role="combobox"]');
      console.log(`Found ${selects.length} select elements`);
      console.log(`Found ${comboboxes.length} combobox elements`);
    }

    // Get page content summary
    console.log('\n=== PAGE ELEMENTS SUMMARY ===');
    const headings = await page.$$eval('h1, h2, h3, h4', els => els.map(e => ({ tag: e.tagName, text: e.textContent.trim() })));
    console.log('Headings:', JSON.stringify(headings, null, 2));

    const allButtons = await page.$$eval('button', els => els.map(e => e.textContent.trim()).filter(t => t));
    console.log('All Buttons:', allButtons);

    // Get full page HTML structure
    console.log('\n=== MAIN CONTENT TEXT ===');
    const mainContent = await page.$eval('main', el => el.innerText).catch(() => 'No main element');
    console.log(mainContent);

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
