/**
 * Feature #157: Test complete login flow with test user
 *
 * This script performs end-to-end testing of the login flow using
 * the seeded test user credentials (test@nocodegdn.com / 123123123)
 */

import { chromium } from 'playwright';

async function testLoginFlow() {
  console.log('=== FEATURE #157: Test Complete Login Flow ===\n');
  console.log('Starting test at:', new Date().toISOString());

  const browser = await chromium.launch({
    headless: false, // Set to false to see the browser
    slowMo: 100 // Slow down for visibility
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 }
  });

  const page = await context.newPage();

  try {
    // Listen for console messages
    const consoleMessages = [];
    page.on('console', msg => {
      const text = msg.text();
      consoleMessages.push({ type: msg.type(), text });
      if (msg.type() === 'error') {
        console.log('🔴 Console Error:', text);
      }
    });

    // Listen for network requests
    const apiRequests = [];
    page.on('request', request => {
      if (request.url().includes('/api/')) {
        apiRequests.push({
          method: request.method(),
          url: request.url(),
          timestamp: new Date().toISOString()
        });
      }
    });

    page.on('response', response => {
      if (response.url().includes('/api/')) {
        const req = apiRequests.find(r => r.url === response.url());
        if (req) {
          req.status = response.status();
          req.ok = response.ok();
        }
      }
    });

    // STEP 1: Navigate to the login page
    console.log('\n📋 Step 1: Navigate to login page');
    await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1000); // Wait for any client-side rendering
    await page.screenshot({ path: 'verification/feature-157-01-login-page.png' });
    console.log('✅ Login page loaded');
    console.log('   URL:', page.url());

    // STEP 2: Check if already logged in (redirect to dashboard)
    if (page.url().includes('/dashboard')) {
      console.log('\n⚠️  Already logged in - logging out first');

      // Look for logout button
      const logoutButton = await page.$('text=Log out, Sign out, or similar');
      if (logoutButton) {
        await logoutButton.click();
        await page.waitForURL('http://localhost:3000');
        console.log('✅ Logged out successfully');
      } else {
        // Clear session manually
        await context.clearCookies();
        await page.goto('http://localhost:3000');
        console.log('✅ Cleared cookies and navigated to login');
      }
    }

    // STEP 3: Verify login form elements
    console.log('\n📋 Step 2: Verify login form elements');

    const emailInput = await page.$('input[type="email"]');
    const passwordInput = await page.$('input[type="password"]');
    const signInButton = await page.$('button[type="submit"]');

    console.log('Email input exists:', !!emailInput);
    console.log('Password input exists:', !!passwordInput);
    console.log('Sign In button exists:', !!signInButton);

    if (!emailInput || !passwordInput || !signInButton) {
      throw new Error('❌ Login form elements not found');
    }

    await page.screenshot({ path: 'verification/feature-157-02-form-elements.png' });
    console.log('✅ All form elements present');

    // STEP 4: Enter test credentials
    console.log('\n📋 Step 3: Enter test credentials');

    await emailInput.fill('test@nocodegdn.com');
    console.log('✅ Email entered: test@nocodegdn.com');

    await passwordInput.fill('123123123');
    console.log('✅ Password entered: 123123123');

    await page.screenshot({ path: 'verification/feature-157-03-credentials-entered.png' });

    // STEP 5: Click Sign In button
    console.log('\n📋 Step 4: Click Sign In button');

    // Wait a moment to see the filled form
    await page.waitForTimeout(1000);

    const buttonClicked = await Promise.race([
      signInButton.click(),
      page.waitForTimeout(5000).then(() => 'timeout')
    ]);

    console.log('✅ Sign In button clicked');

    // STEP 6: Wait for navigation/redirect
    console.log('\n📋 Step 5: Wait for authentication response');

    // Wait for either redirect to dashboard or error
    await page.waitForTimeout(3000);

    const currentUrl = page.url();
    console.log('Current URL after login attempt:', currentUrl);

    await page.screenshot({ path: 'verification/feature-157-04-after-login.png' });

    // STEP 7: Check for error message
    console.log('\n📋 Step 6: Check for error message');

    const errorElements = await page.$$('.text-destructive, .bg-destructive');
    if (errorElements.length > 0) {
      const errorTexts = await Promise.all(
        errorElements.map(el => el.textContent())
      );
      console.log('⚠️  Error messages found:', errorTexts.filter(Boolean));
    } else {
      console.log('✅ No error messages visible');
    }

    // STEP 8: Verify authentication success
    console.log('\n📋 Step 7: Verify authentication');

    const isAuthenticated = currentUrl.includes('/dashboard');
    console.log('Redirected to dashboard:', isAuthenticated);

    if (isAuthenticated) {
      console.log('✅ Authentication successful!');

      await page.screenshot({ path: 'verification/feature-157-05-dashboard.png', fullPage: true });
      console.log('✅ Dashboard screenshot saved');

      // Verify dashboard elements
      const dashboardElements = await page.$$('h1, h2, [data-testid="dashboard"]');
      console.log('Dashboard elements found:', dashboardElements.length);

      // Check for user profile/info
      const userInfo = await page.$('text=test@nocodegdn.com, text=Test User, or similar');
      console.log('User info visible on dashboard:', !!userInfo);

    } else {
      console.log('❌ Authentication failed - not redirected to dashboard');
      console.log('Current URL:', currentUrl);
    }

    // STEP 9: Check API requests
    console.log('\n📋 Step 8: API request summary');
    console.log('Total API requests:', apiRequests.length);

    const authRequests = apiRequests.filter(r => r.url.includes('/auth/'));
    console.log('Auth API requests:', authRequests.length);

    authRequests.forEach(req => {
      console.log(`  ${req.method} ${req.url}`);
      console.log(`    Status: ${req.status}, OK: ${req.ok}`);
    });

    // STEP 10: Check console errors
    console.log('\n📋 Step 9: Console check');
    const errors = consoleMessages.filter(m => m.type === 'error');
    console.log('Console errors:', errors.length);

    if (errors.length > 0) {
      console.log('Error messages:');
      errors.slice(0, 5).forEach(e => console.log('  -', e.text));
    } else {
      console.log('✅ No console errors');
    }

    // SUMMARY
    console.log('\n' + '='.repeat(60));
    console.log('TEST SUMMARY');
    console.log('='.repeat(60));

    const results = {
      step1_loginPageLoaded: true,
      step2_formElementsPresent: !!emailInput && !!passwordInput && !!signInButton,
      step3_credentialsEntered: true,
      step4_buttonClicked: true,
      step5_redirectedToDashboard: isAuthenticated,
      step6_dashboardAccessible: isAuthenticated,
      step7_noConsoleErrors: errors.length === 0,
      step8_apiCallsMade: authRequests.length > 0,
    };

    Object.entries(results).forEach(([step, passed]) => {
      const icon = passed ? '✅' : '❌';
      console.log(`${icon} ${step}: ${passed ? 'PASS' : 'FAIL'}`);
    });

    const allPassed = Object.values(results).every(v => v);

    console.log('\n' + '='.repeat(60));
    if (allPassed) {
      console.log('🎉 ALL TESTS PASSED!');
    } else {
      console.log('⚠️  SOME TESTS FAILED');
    }
    console.log('='.repeat(60) + '\n');

  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);
    console.error(error.stack);

    await page.screenshot({ path: 'verification/feature-157-error.png' });
    console.log('Error screenshot saved');

  } finally {
    await browser.close();
    console.log('Test completed at:', new Date().toISOString());
  }
}

// Run the test
testLoginFlow().catch(console.error);
