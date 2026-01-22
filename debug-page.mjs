import { chromium } from 'playwright';

async function debugPage() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  try {
    console.log('Navigating to http://localhost:3000');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

    console.log('Current URL:', page.url());
    console.log('Page title:', await page.title());

    // Wait a bit
    await page.waitForTimeout(2000);

    // Take screenshot
    await page.screenshot({ path: 'debug-page.png' });
    console.log('Screenshot saved');

    // Check for any redirects
    console.log('Final URL:', page.url());

    // Look for password field
    const passwordFields = await page.$$('input[type="password"]');
    console.log('Password fields found:', passwordFields.length);

    const allInputs = await page.$$('input');
    console.log('All input fields:', allInputs.length);

    // Get page content
    const bodyText = await page.evaluate(() => document.body.innerText);
    console.log('Page contains "Password":', bodyText.includes('Password'));

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await browser.close();
  }
}

debugPage();
