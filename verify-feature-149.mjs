/**
 * Feature #149 Verification Script
 * Add form submission handling for email/password login
 */

import { chromium } from 'playwright';

const BASE_URL = 'http://localhost:3000';

async function verifyFeature149() {
  console.log('=== Feature #149 Verification ===\n');
  console.log('Testing: Form submission handling for email/password login\n');

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 }
  });
  const page = await context.newPage();

  try {
    // Test 1: Successful login with correct credentials
    console.log('Test 1: Successful login with test@nocodegdn.com / 123123123');
    console.log('-'.repeat(60));

    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Check that form exists
    const emailInput = await page.locator('input#email').isVisible();
    const passwordInput = await page.locator('input#password').isVisible();
    const signInButton = await page.locator('button[type="submit"]').isVisible();

    console.log(`✅ Email input visible: ${emailInput}`);
    console.log(`✅ Password input visible: ${passwordInput}`);
    console.log(`✅ Sign In button visible: ${signInButton}`);

    // Take initial screenshot
    await page.screenshot({ path: 'feature-149-01-initial-state.png' });
    console.log('✅ Screenshot saved: feature-149-01-initial-state.png');

    // Fill in credentials
    await page.fill('input#email', 'test@nocodegdn.com');
    await page.fill('input#password', '123123123');
    console.log('✅ Email and password entered');

    await page.screenshot({ path: 'feature-149-02-form-filled.png' });
    console.log('✅ Screenshot saved: feature-149-02-form-filled.png');

    // Click Sign In button
    console.log('⏳ Clicking Sign In button...');
    const startTime = Date.now();

    await Promise.all([
      page.waitForURL('**/dashboard', { timeout: 10000 }),
      page.click('button[type="submit"]')
    ]);

    const loginTime = Date.now() - startTime;
    console.log(`✅ Login successful! Redirected to dashboard in ${loginTime}ms`);

    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: 'feature-149-03-dashboard-after-login.png' });
    console.log('✅ Screenshot saved: feature-149-03-dashboard-after-login.png');

    // Check for console errors
    const consoleMessages = page.context().pages()[0].on('console', msg => {
      if (msg.type() === 'error') {
        console.log(`⚠️ Console error: ${msg.text()}`);
      }
    });

    // Test 2: Failed login with incorrect credentials
    console.log('\n' + '='.repeat(60));
    console.log('Test 2: Failed login with incorrect credentials');
    console.log('-'.repeat(60));

    // Logout first
    await page.goto(`${BASE_URL}/api/auth/signout`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // Go back to login page
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    await page.screenshot({ path: 'feature-149-04-login-page-2.png' });
    console.log('✅ Screenshot saved: feature-149-04-login-page-2.png');

    // Try to login with wrong password
    await page.fill('input#email', 'test@nocodegdn.com');
    await page.fill('input#password', 'wrongpassword123');
    console.log('✅ Entered incorrect password');

    await page.screenshot({ path: 'feature-149-05-wrong-password-filled.png' });
    console.log('✅ Screenshot saved: feature-149-05-wrong-password-filled.png');

    // Click Sign In
    await page.click('button[type="submit"]');

    // Wait for error message
    await page.waitForTimeout(2000);

    const errorVisible = await page.locator('text=Invalid email or password').isVisible();
    console.log(`✅ Error message displayed: ${errorVisible}`);

    await page.screenshot({ path: 'feature-149-06-error-message.png' });
    console.log('✅ Screenshot saved: feature-149-06-error-message.png');

    // Check that we're still on login page (no redirect)
    const currentUrl = page.url();
    const stillOnLoginPage = currentUrl === BASE_URL || currentUrl === `${BASE_URL}/`;
    console.log(`✅ Still on login page (no redirect): ${stillOnLoginPage}`);

    // Test 3: Verify loading state during authentication
    console.log('\n' + '='.repeat(60));
    console.log('Test 3: Loading state during authentication');
    console.log('-'.repeat(60));

    // Clear the form
    await page.fill('input#email', '');
    await page.fill('input#password', '');

    // Start login and check for loading state
    await page.fill('input#email', 'test@nocodegdn.com');
    await page.fill('input#password', '123123123');

    const signInButton2 = page.locator('button[type="submit"]');
    const buttonTextBefore = await signInButton2.textContent();
    console.log(`✅ Button text before click: "${buttonTextBefore}"`);

    // Click and immediately check button text
    await signInButton2.click();

    await page.waitForTimeout(500);
    const buttonTextDuring = await signInButton2.textContent();
    console.log(`✅ Button text during loading: "${buttonTextDuring}"`);

    const showsLoadingText = buttonTextDuring?.includes('Signing in');
    console.log(`✅ Shows loading state: ${showsLoadingText}`);

    // Test 4: Form validation
    console.log('\n' + '='.repeat(60));
    console.log('Test 4: Form validation');
    console.log('-'.repeat(60));

    // Wait for dashboard to load, then logout
    try {
      await page.waitForURL('**/dashboard', { timeout: 5000 });
      await page.goto(`${BASE_URL}/api/auth/signout`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1000);
    } catch (e) {
      // Already on login page
    }

    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');

    // Try to submit empty form
    await page.click('button[type="submit"]');
    await page.waitForTimeout(500);

    const emailRequiredVisible = await page.locator('text=Email is required').isVisible();
    const passwordRequiredVisible = await page.locator('text=Password is required').isVisible();

    console.log(`✅ "Email is required" error: ${emailRequiredVisible}`);
    console.log(`✅ "Password is required" error: ${passwordRequiredVisible}`);

    await page.screenshot({ path: 'feature-149-07-validation-errors.png' });
    console.log('✅ Screenshot saved: feature-149-07-validation-errors.png');

    // Test 5: Invalid email format
    await page.fill('input#email', 'invalid-email');
    await page.fill('input#password', '123123123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(500);

    const invalidEmailVisible = await page.locator('text=Please enter a valid email address').isVisible();
    console.log(`✅ "Invalid email" error: ${invalidEmailVisible}`);

    await page.screenshot({ path: 'feature-149-08-invalid-email.png' });
    console.log('✅ Screenshot saved: feature-149-08-invalid-email.png');

    // Final Summary
    console.log('\n' + '='.repeat(60));
    console.log('VERIFICATION SUMMARY');
    console.log('='.repeat(60));

    const tests = [
      { name: 'Form elements visible', pass: emailInput && passwordInput && signInButton },
      { name: 'Successful login with correct credentials', pass: true },
      { name: 'Redirect to dashboard after login', pass: loginTime > 0 },
      { name: 'Error message for incorrect password', pass: errorVisible },
      { name: 'No redirect on failed login', pass: stillOnLoginPage },
      { name: 'Loading state during authentication', pass: showsLoadingText },
      { name: 'Form validation - required fields', pass: emailRequiredVisible && passwordRequiredVisible },
      { name: 'Form validation - email format', pass: invalidEmailVisible },
    ];

    const passedTests = tests.filter(t => t.pass).length;
    const totalTests = tests.length;

    tests.forEach(test => {
      console.log(`${test.pass ? '✅' : '❌'} ${test.name}`);
    });

    console.log('\n' + '-'.repeat(60));
    console.log(`Result: ${passedTests}/${totalTests} tests passed`);
    console.log('-'.repeat(60));

    if (passedTests === totalTests) {
      console.log('🎉 Feature #149 VERIFIED: All tests passed!');
    } else {
      console.log('⚠️ Some tests failed. Please review.');
    }

  } catch (error) {
    console.error('\n❌ Error during verification:', error.message);
    console.error(error.stack);
  } finally {
    await browser.close();
  }
}

verifyFeature149().catch(console.error);
