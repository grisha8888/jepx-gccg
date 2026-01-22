const { chromium } = require('playwright');
const path = require('path');

const SCREENSHOT_DIR = '/Users/nvb/git/shadow-trading-poc/.playwright-mcp';

async function testLogoutFeature() {
  const results = {
    steps: [],
    consoleErrors: [],
    overallPass: true
  };

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 }
  });
  const page = await context.newPage();

  // Capture console errors
  page.on('console', msg => {
    if (msg.type() === 'error') {
      results.consoleErrors.push(msg.text());
    }
  });

  try {
    // Step 1: Navigate to dashboard with dev mode
    console.log('Step 1: Navigating to dashboard with dev mode...');
    await page.goto('http://localhost:3000/dashboard?dev=true', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Verify dashboard loaded
    const dashboardHeading = await page.locator('h2:has-text("Dashboard")').isVisible();
    const sidebarVisible = await page.locator('nav, [class*="sidebar"]').first().isVisible();

    if (dashboardHeading && sidebarVisible) {
      results.steps.push({ step: 1, name: 'Dashboard loads with dev mode', pass: true });
      console.log('  PASS: Dashboard loaded successfully');
    } else {
      results.steps.push({ step: 1, name: 'Dashboard loads with dev mode', pass: false, reason: 'Dashboard heading or sidebar not visible' });
      results.overallPass = false;
      console.log('  FAIL: Dashboard did not load properly');
    }

    // Step 2: Find and verify logout button in header
    console.log('Step 2: Finding logout button...');
    const logoutButton = page.locator('button:has-text("Logout")');
    const logoutVisible = await logoutButton.isVisible();

    if (logoutVisible) {
      results.steps.push({ step: 2, name: 'Logout button visible in header', pass: true });
      console.log('  PASS: Logout button found');
    } else {
      results.steps.push({ step: 2, name: 'Logout button visible in header', pass: false, reason: 'Logout button not found' });
      results.overallPass = false;
      console.log('  FAIL: Logout button not found');
    }

    // Take screenshot of dashboard with logout button
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'regression-test-feature-4-before-logout.png'), fullPage: false });
    console.log('  Screenshot saved: regression-test-feature-4-before-logout.png');

    // Step 3: Click the logout button
    console.log('Step 3: Clicking logout button...');
    await logoutButton.click();

    // Wait for navigation
    await page.waitForTimeout(2000);
    await page.waitForLoadState('networkidle');

    // Step 4: Verify redirect to landing page
    console.log('Step 4: Verifying redirect to landing page...');
    const currentUrl = page.url();
    const isOnLandingPage = currentUrl === 'http://localhost:3000/' || currentUrl === 'http://localhost:3000';

    // Check for landing page content
    const landingHeading = await page.locator('h1:has-text("JEPX Shadow Trading")').isVisible();
    const signInButton = await page.locator('button:has-text("Sign in with Google")').isVisible();

    if (isOnLandingPage && (landingHeading || signInButton)) {
      results.steps.push({ step: 3, name: 'Redirected to landing page after logout', pass: true });
      console.log('  PASS: Redirected to landing page');
    } else {
      results.steps.push({ step: 3, name: 'Redirected to landing page after logout', pass: false, reason: `URL: ${currentUrl}, Landing content visible: ${landingHeading || signInButton}` });
      results.overallPass = false;
      console.log(`  FAIL: Not on landing page. URL: ${currentUrl}`);
    }

    // Take screenshot of landing page after logout
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'regression-test-feature-4-after-logout.png'), fullPage: false });
    console.log('  Screenshot saved: regression-test-feature-4-after-logout.png');

    // Step 5: Try to access protected route WITHOUT dev=true
    console.log('Step 5: Testing protected route access (without dev mode)...');
    await page.goto('http://localhost:3000/dashboard', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    const finalUrl = page.url();
    const redirectedToLanding = finalUrl === 'http://localhost:3000/' || finalUrl === 'http://localhost:3000';

    // Also check if dashboard content is NOT visible (user should be redirected)
    const dashboardStillVisible = await page.locator('h2:has-text("Dashboard")').isVisible();

    if (redirectedToLanding || !dashboardStillVisible) {
      results.steps.push({ step: 4, name: 'Protected route redirects unauthenticated user', pass: true });
      console.log('  PASS: Protected route correctly blocked');
    } else {
      results.steps.push({ step: 4, name: 'Protected route redirects unauthenticated user', pass: false, reason: `URL: ${finalUrl}, Dashboard visible: ${dashboardStillVisible}` });
      results.overallPass = false;
      console.log(`  FAIL: Protected route accessible without auth. URL: ${finalUrl}`);
    }

    // Take final screenshot
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'regression-test-feature-4-protected-route-redirect.png'), fullPage: false });
    console.log('  Screenshot saved: regression-test-feature-4-protected-route-redirect.png');

  } catch (error) {
    console.error('Test error:', error.message);
    results.steps.push({ step: 'error', name: 'Test execution', pass: false, reason: error.message });
    results.overallPass = false;

    // Take error screenshot
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'regression-test-feature-4-error.png'), fullPage: true });
  } finally {
    await browser.close();
  }

  // Print summary
  console.log('\n========== TEST RESULTS ==========');
  console.log('Feature #4: User can logout\n');

  results.steps.forEach(step => {
    const status = step.pass ? 'PASS' : 'FAIL';
    console.log(`[${status}] Step ${step.step}: ${step.name}`);
    if (!step.pass && step.reason) {
      console.log(`       Reason: ${step.reason}`);
    }
  });

  if (results.consoleErrors.length > 0) {
    console.log('\nConsole Errors:');
    results.consoleErrors.forEach(err => console.log(`  - ${err}`));
  } else {
    console.log('\nNo console errors observed.');
  }

  console.log(`\n========== OVERALL: ${results.overallPass ? 'PASS' : 'FAIL'} ==========`);

  return results;
}

testLogoutFeature().catch(console.error);
