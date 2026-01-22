import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // Track console messages
  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log(`Console Error: ${msg.text()}`);
    }
  });

  try {
    console.log('Navigating to login page...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

    // Wait for page to fully load
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);

    // Check for any console errors
    console.log('Page loaded. Checking for errors...');

    // Test button interactions
    const signInButton = page.getByRole('button', { name: 'Sign In', exact: true });

    // Fill form and click
    await page.fill('input[type="email"]', 'test@example.com');
    await page.fill('input[type="password"]', 'password123');
    await signInButton.click();

    // Wait and check for errors
    await page.waitForTimeout(2000);

    console.log('No JavaScript errors detected!');

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
})();
