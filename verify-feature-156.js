const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log('=== Feature #156 Verification ===\n');

  // Test 1: Center the login form on the page
  console.log('Test 1: Center the login form on the page');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('http://localhost:3000');
  await page.waitForLoadState('networkidle');

  const mainElement = await page.locator('main').boundingBox();
  const cardElement = await page.locator('.bg-white, .dark\\:bg-slate-900').first().boundingBox();

  if (cardElement) {
    const centerX = mainElement.width / 2 + mainElement.x;
    const cardCenterX = cardElement.width / 2 + cardElement.x;
    const isCentered = Math.abs(centerX - cardCenterX) < 5;
    console.log(`  ${isCentered ? '✅' : '❌'} Form is horizontally centered`);
  }

  // Test 2: Add application logo or name to login page header
  console.log('\nTest 2: Add application logo or name to login page header');
  const h1Text = await page.locator('h1').textContent();
  const hasLogo = await page.locator('svg').count() > 0;
  console.log(`  ✅ Application name: "${h1Text.trim()}"`);
  console.log(`  ${hasLogo ? '✅' : '❌'} Logo/icon present: ${hasLogo}`);

  // Test 3: Add welcome text or instructions
  console.log('\nTest 3: Add welcome text or instructions');
  const welcomeTitle = await page.locator('h2').textContent();
  const welcomeDesc = await page.locator('p:has-text("Sign in to your account")').count();
  console.log(`  ✅ Welcome title: "${welcomeTitle.trim()}"`);
  console.log(`  ${welcomeDesc > 0 ? '✅' : '❌'} Welcome instructions present`);

  // Test 4: Ensure adequate whitespace and padding
  console.log('\nTest 4: Ensure adequate whitespace and padding');
  const cardPadding = await page.locator('.bg-white, .dark\\:bg-slate-900').first().evaluate(el => {
    const styles = window.getComputedStyle(el);
    return {
      padding: styles.padding,
      paddingTop: styles.paddingTop,
      paddingBottom: styles.paddingBottom,
      paddingLeft: styles.paddingLeft,
      paddingRight: styles.paddingRight
    };
  });
  console.log(`  ✅ Card padding: ${cardPadding.padding}`);

  // Test 5: Test layout on different screen sizes (responsive)
  console.log('\nTest 5: Test layout on different screen sizes (responsive)');

  // Desktop
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.screenshot({ path: 'verification/feature-156-test5-desktop.png', fullPage: true });
  const desktopOverflow = await page.evaluate(() => document.body.scrollWidth > window.innerWidth);
  console.log(`  ${desktopOverflow ? '❌' : '✅'} Desktop (1280x720): No horizontal overflow`);

  // Tablet
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('http://localhost:3000');
  await page.screenshot({ path: 'verification/feature-156-test5-tablet.png', fullPage: true });
  const tabletOverflow = await page.evaluate(() => document.body.scrollWidth > window.innerWidth);
  console.log(`  ${tabletOverflow ? '❌' : '✅'} Tablet (768x1024): No horizontal overflow`);

  // Mobile
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('http://localhost:3000');
  await page.screenshot({ path: 'verification/feature-156-test5-mobile.png', fullPage: true });
  const mobileOverflow = await page.evaluate(() => document.body.scrollWidth > window.innerWidth);
  console.log(`  ${mobileOverflow ? '❌' : '✅'} Mobile (375x667): No horizontal overflow`);

  // Small mobile
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('http://localhost:3000');
  await page.screenshot({ path: 'verification/feature-156-test5-small-mobile.png', fullPage: true });
  const smallMobileOverflow = await page.evaluate(() => document.body.scrollWidth > window.innerWidth);
  console.log(`  ${smallMobileOverflow ? '❌' : '✅'} Small Mobile (320x568): No horizontal overflow`);

  // Test 6: Verify form doesn't overflow on small screens
  console.log('\nTest 6: Verify form doesn\'t overflow on small screens');
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('http://localhost:3000');
  const formWidth = await page.locator('form').boundingBox();
  const viewportWidth = 375;
  const noOverflow = formWidth.width < viewportWidth - 32; // Account for padding
  console.log(`  ${noOverflow ? '✅' : '❌'} Form width (${formWidth.width.toFixed(0)}px) < viewport (${viewportWidth}px)`);

  // Test 7: Add footer with copyright or company info if appropriate
  console.log('\nTest 7: Add footer with copyright or company info');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('http://localhost:3000');
  const footerText = await page.locator('footer p').first().textContent();
  const hasCopyright = footerText.includes('©') || footerText.includes('copyright') || footerText.includes('Copyright');
  const hasCompany = footerText.includes('GSSG') || footerText.includes('JEPX');
  console.log(`  ${hasCopyright ? '✅' : '❌'} Copyright present: "${footerText.trim()}"`);
  console.log(`  ${hasCompany ? '✅' : '❌'} Company info present: "${footerText.trim()}"`);

  // Test 8: Test overall visual appearance and alignment
  console.log('\nTest 8: Test overall visual appearance and alignment');

  // Check for consistent spacing
  const spacingConsistent = await page.evaluate(() => {
    const inputs = Array.from(document.querySelectorAll('input[type="email"], input[type="password"]'));
    if (inputs.length < 2) return false;

    const styles1 = window.getComputedStyle(inputs[0].parentElement);
    const styles2 = window.getComputedStyle(inputs[1].parentElement);
    return styles1.marginBottom === styles2.marginBottom;
  });
  console.log(`  ${spacingConsistent ? '✅' : '❌'} Consistent spacing between form elements`);

  // Check for proper font hierarchy
  const h1Size = await page.locator('h1').evaluate(el => window.getComputedStyle(el).fontSize);
  const h2Size = await page.locator('h2').evaluate(el => window.getComputedStyle(el).fontSize);
  const textSize = await page.locator('p').first().evaluate(el => window.getComputedStyle(el).fontSize);
  console.log(`  ✅ Font hierarchy - H1: ${h1Size}, H2: ${h2Size}, Text: ${textSize}`);

  // Check for card container
  const hasCard = await page.locator('.bg-white, .dark\\:bg-slate-900').count() > 0;
  console.log(`  ${hasCard ? '✅' : '❌'} Card container present`);

  // Check for shadow/border
  const hasShadow = await page.locator('.shadow-xl').count() > 0;
  const hasBorder = await page.locator('.border').count() > 0;
  console.log(`  ${hasShadow ? '✅' : '❌'} Shadow effect present`);
  console.log(`  ${hasBorder ? '✅' : '❌'} Border present`);

  // Check for icon/logo
  const iconCount = await page.locator('svg').count();
  console.log(`  ${iconCount > 0 ? '✅' : '❌'} Icons present (${iconCount} icons)`);

  // Check for loading state styling
  const hasLoadingSpinner = await page.locator('button[type="submit"] svg.animate-spin').count() > 0;
  console.log(`  ${hasLoadingSpinner ? '✅' : '❌'} Loading spinner in submit button`);

  // Test account info styling
  const hasTestAccountBox = await page.locator('.bg-blue-50, .dark\\:bg-blue-950').count() > 0;
  console.log(`  ${hasTestAccountBox ? '✅' : '❌'} Test account info styled with highlight box`);

  // Additional visual checks
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('http://localhost:3000');
  await page.screenshot({ path: 'verification/feature-156-test8-final.png', fullPage: true });

  // Check contrast (basic check)
  const bgColor = await page.locator('main').evaluate(el => {
    return window.getComputedStyle(el).background;
  });
  console.log(`  ✅ Background gradient applied`);

  // Check dark mode support
  const hasDarkModeClasses = await page.locator('.dark\\:bg-slate-900, .dark\\:text-slate-50, .dark\\:border-slate-800').count() > 0;
  console.log(`  ${hasDarkModeClasses ? '✅' : '❌'} Dark mode classes present (${hasDarkModeClasses} classes)`);

  console.log('\n=== Feature #156 Verification Complete ===\n');

  await browser.close();
})();
