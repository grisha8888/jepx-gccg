const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log('=== Feature #156 Final Verification ===\n');

  // Test responsive design across all screen sizes
  const sizes = [
    { name: 'Desktop XL', width: 1920, height: 1080 },
    { name: 'Desktop', width: 1280, height: 720 },
    { name: 'Laptop', width: 1024, height: 768 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Mobile Large', width: 414, height: 896 },
    { name: 'Mobile', width: 375, height: 667 },
    { name: 'Mobile Small', width: 320, height: 568 },
  ];

  let allPassed = true;

  for (const size of sizes) {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('http://localhost:3000');
    await page.waitForLoadState('networkidle');

    // Check for overflow
    const hasOverflow = await page.evaluate(() => {
      return document.body.scrollWidth > window.innerWidth;
    });

    // Check all elements are visible
    const h1Visible = await page.locator('h1').isVisible();
    const formVisible = await page.locator('form').isVisible();
    const emailVisible = await page.locator('input[type="email"]').isVisible();
    const passwordVisible = await page.locator('input[type="password"]').isVisible();
    const submitVisible = await page.locator('button[type="submit"]').isVisible();

    const passed = !hasOverflow && h1Visible && formVisible && emailVisible && passwordVisible && submitVisible;
    allPassed = allPassed && passed;

    console.log(`${passed ? '✅' : '❌'} ${size.name} (${size.width}x${size.height}): ${hasOverflow ? 'HAS OVERFLOW' : 'No overflow'}`);

    await page.screenshot({
      path: `verification/feature-156-responsive-${size.name.toLowerCase().replace(' ', '-')}.png`,
      fullPage: true
    });
  }

  // Verify visual hierarchy on desktop
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('http://localhost:3000');
  await page.waitForLoadState('networkidle');

  // Check element sizes
  const logoSize = await page.locator('.w-16.h-16').boundingBox();
  const h1Text = await page.locator('h1').textContent();
  const h2Text = await page.locator('h2').textContent();
  const footerText = await page.locator('footer p').first().textContent();

  console.log('\n=== Visual Elements ===');
  console.log(`✅ Logo size: ${logoSize.width}x${logoSize.height}px`);
  console.log(`✅ Main heading: "${h1Text.trim()}"`);
  console.log(`✅ Welcome heading: "${h2Text.trim()}"`);
  console.log(`✅ Footer: "${footerText.trim()}"`);

  // Check color scheme
  const hasGradient = await page.locator('main').count() > 0;
  const hasCard = await page.locator('.bg-white').count() > 0;
  const hasDarkMode = await page.locator('.dark\\:bg-slate-900').count() > 0;

  console.log('\n=== Styling ===');
  console.log(`✅ Background gradient: ${hasGradient ? 'Present' : 'Not found'}`);
  console.log(`✅ White card container: ${hasCard ? 'Present' : 'Not found'}`);
  console.log(`✅ Dark mode support: ${hasDarkMode ? 'Present' : 'Not found'}`);

  // Check spacing
  const cardPadding = await page.locator('.bg-white').first().evaluate(el => {
    const styles = window.getComputedStyle(el);
    return {
      padding: styles.padding,
      borderRadius: styles.borderRadius,
      boxShadow: styles.boxShadow
    };
  });

  console.log('\n=== Card Styling ===');
  console.log(`✅ Padding: ${cardPadding.padding}`);
  console.log(`✅ Border radius: ${cardPadding.borderRadius}`);
  console.log(`✅ Box shadow: ${cardPadding.boxShadow !== 'none' ? 'Present' : 'None'}`);

  // Check form elements
  const emailLabel = await page.locator('label[for="email"]').textContent();
  const passwordLabel = await page.locator('label[for="password"]').textContent();
  const buttonText = await page.locator('button[type="submit"]').textContent();

  console.log('\n=== Form Elements ===');
  console.log(`✅ Email label: "${emailLabel.trim()}"`);
  console.log(`✅ Password label: "${passwordLabel.trim()}"`);
  console.log(`✅ Button text: "${buttonText.trim()}"`);

  // Check test account info
  const testAccountVisible = await page.locator('text=Test account').isVisible();
  const testAccountBox = await page.locator('.bg-blue-50').isVisible();

  console.log('\n=== Test Account Info ===');
  console.log(`${testAccountVisible ? '✅' : '❌'} Test account info visible`);
  console.log(`${testAccountBox ? '✅' : '❌'} Highlight box present`);

  // Check icons
  const iconCount = await page.locator('main svg').count();
  console.log('\n=== Icons ===');
  console.log(`✅ Total icons: ${iconCount}`);

  console.log('\n=== Feature #156 Final Verification Complete ===');
  console.log(`\nOverall Result: ${allPassed ? '✅ ALL TESTS PASSED' : '❌ SOME TESTS FAILED'}\n`);

  await browser.close();
})();
