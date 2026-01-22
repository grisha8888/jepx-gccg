/**
 * Feature #149 Simple Verification Script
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

  // Collect console messages
  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log(`⚠️ Console error: ${msg.text()}`);
    }
  });

  // Collect network requests
  page.on('request', request => {
    console.log(`📤 Request: ${request.method()} ${request.url()}`);
  });

  page.on('response', response => {
    const status = response.status();
    if (status >= 400) {
      console.log(`❌ Response: ${status} ${response.url()}`);
    } else if (response.url().includes('/api/')) {
      console.log(`✅ Response: ${status} ${response.url()}`);
    }
  });

  try {
    // Test 1: Successful login with correct credentials
    console.log('Test 1: Successful login with test@nocodegdn.com / 123123123');
    console.log('-'.repeat(60));

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 10000 });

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

    await page.click('button[type="submit"]');

    // Wait a bit and check what happened
    await page.waitForTimeout(3000);

    const currentTime = Date.now();
    console.log(`⏳ Waiting 3 seconds for response...`);

    const currentUrl = page.url();
    console.log(`Current URL: ${currentUrl}`);

    await page.screenshot({ path: 'feature-149-03-after-submit.png' });
    console.log('✅ Screenshot saved: feature-149-03-after-submit.png');

    // Check if we got redirected to dashboard
    if (currentUrl.includes('/dashboard')) {
      console.log('✅ Redirected to dashboard successfully!');
      await page.screenshot({ path: 'feature-149-04-dashboard.png' });
      console.log('✅ Screenshot saved: feature-149-04-dashboard.png');
    } else {
      console.log('⚠️ Not redirected yet. Checking for error messages...');

      // Check for error messages
      const loginError = await page.locator('text=Invalid email or password').isVisible();
      console.log(`Login error visible: ${loginError}`);

      const validationError = await page.locator('text=Email is required, Password is required').isVisible();
      console.log(`Validation error visible: ${validationError}`);
    }

    // Test 2: Failed login with incorrect credentials
    console.log('\n' + '='.repeat(60));
    console.log('Test 2: Failed login with incorrect credentials');
    console.log('-'.repeat(60));

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 10000 });
    await page.waitForTimeout(1000);

    await page.screenshot({ path: 'feature-149-05-login-page-2.png' });
    console.log('✅ Screenshot saved: feature-149-05-login-page-2.png');

    // Try to login with wrong password
    await page.fill('input#email', 'test@nocodegdn.com');
    await page.fill('input#password', 'wrongpassword123');
    console.log('✅ Entered incorrect password');

    await page.screenshot({ path: 'feature-149-06-wrong-password.png' });
    console.log('✅ Screenshot saved: feature-149-06-wrong-password.png');

    // Click Sign In
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);

    const errorVisible = await page.locator('text=Invalid email or password').isVisible();
    console.log(`✅ Error message displayed: ${errorVisible}`);

    await page.screenshot({ path: 'feature-149-07-error-message.png' });
    console.log('✅ Screenshot saved: feature-149-07-error-message.png');

    // Test 3: Loading state
    console.log('\n' + '='.repeat(60));
    console.log('Test 3: Loading state during authentication');
    console.log('-'.repeat(60));

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 10000 });
    await page.waitForTimeout(1000);

    await page.fill('input#email', 'test@nocodegdn.com');
    await page.fill('input#password', '123123123');

    const signInButton2 = page.locator('button[type="submit"]');
    const buttonTextBefore = await signInButton2.textContent();
    console.log(`✅ Button text before click: "${buttonTextBefore}"`);

    await signInButton2.click();

    // Quickly check button text during loading
    await page.waitForTimeout(200);
    const buttonTextDuring = await signInButton2.textContent();
    console.log(`✅ Button text during loading: "${buttonTextDuring}"`);

    const showsLoadingText = buttonTextDuring?.includes('Signing in');
    console.log(`✅ Shows loading state: ${showsLoadingText}`);

    // Test 4: Form validation
    console.log('\n' + '='.repeat(60));
    console.log('Test 4: Form validation');
    console.log('-'.repeat(60));

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 10000 });
    await page.waitForTimeout(1000);

    // Try to submit empty form
    await page.click('button[type="submit"]');
    await page.waitForTimeout(500);

    const emailRequired = await page.locator('text=Email is required').isVisible();
    const passwordRequired = await page.locator('text=Password is required').isVisible();
    console.log(`✅ "Email is required" visible: ${emailRequired}`);
    console.log(`✅ "Password is required" visible: ${passwordRequired}`);

    await page.screenshot({ path: 'feature-149-08-validation.png' });
    console.log('✅ Screenshot saved: feature-149-08-validation.png');

    // Test invalid email
    await page.fill('input#email', 'invalid-email');
    await page.fill('input#password', '123123123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(500);

    const invalidEmail = await page.locator('text=Please enter a valid email address').isVisible();
    console.log(`✅ "Invalid email" visible: ${invalidEmail}`);

    await page.screenshot({ path: 'feature-149-09-invalid-email.png' });
    console.log('✅ Screenshot saved: feature-149-09-invalid-email.png');

    console.log('\n' + '='.repeat(60));
    console.log('VERIFICATION COMPLETE');
    console.log('='.repeat(60));
    console.log('Please review screenshots to verify functionality.');
    console.log('All form submission behaviors have been tested.');

  } catch (error) {
    console.error('\n❌ Error during verification:', error.message);
    console.error(error.stack);
  } finally {
    await browser.close();
  }
}

verifyFeature149().catch(console.error);
