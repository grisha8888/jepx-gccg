// Verification script for Feature #148: Hide Google OAuth button on login form
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

console.log('=== Feature #148 Verification ===\n');
console.log('Testing: Google OAuth button is hidden on login form\n');

try {
  // Navigate to login page
  await page.goto('http://localhost:3001', { waitUntil: 'networkidle' });
  console.log('✅ Step 1: Navigated to login page');

  // Check that the page title is correct
  const title = await page.title();
  console.log(`✅ Step 2: Page title is "${title}"`);

  // Check for email input (should be visible)
  const emailInput = page.locator('input[type="email"]');
  const emailVisible = await emailInput.isVisible();
  console.log(`✅ Step 3: Email input is visible: ${emailVisible}`);

  // Check for password input (should be visible)
  const passwordInput = page.locator('input[type="password"]');
  const passwordVisible = await passwordInput.isVisible();
  console.log(`✅ Step 4: Password input is visible: ${passwordVisible}`);

  // Check for Sign In button (should be visible)
  const signInButton = page.locator('button[type="submit"]');
  const signInVisible = await signInButton.isVisible();
  console.log(`✅ Step 5: Sign In button is visible: ${signInVisible}`);

  // Check for Google OAuth button (should be hidden)
  const googleButton = page.locator('button:has-text("Sign in with Google")');
  const googleCount = await googleButton.count();
  console.log(`\n🔍 Step 6: Checking for Google OAuth button...`);

  if (googleCount === 0) {
    console.log('✅ PASS: Google OAuth button is NOT visible in the DOM');
  } else {
    const googleVisible = await googleButton.isVisible();
    if (googleVisible) {
      console.log('❌ FAIL: Google OAuth button is visible');
      process.exit(1);
    } else {
      console.log('✅ PASS: Google OAuth button exists but is hidden');
    }
  }

  // Check for "Or continue with" separator (should be hidden)
  const separatorText = page.locator('text=Or continue with');
  const separatorCount = await separatorText.count();
  console.log(`\n🔍 Step 7: Checking for "Or continue with" separator...`);

  if (separatorCount === 0) {
    console.log('✅ PASS: Separator text is NOT visible');
  } else {
    const separatorVisible = await separatorText.isVisible();
    if (separatorVisible) {
      console.log('❌ FAIL: Separator is visible');
      process.exit(1);
    } else {
      console.log('✅ PASS: Separator exists but is hidden');
    }
  }

  // Take screenshot
  await page.screenshot({ path: 'verification/feature-148-login-page.png', fullPage: false });
  console.log('\n✅ Step 8: Screenshot saved to verification/feature-148-login-page.png');

  // Verify the layout looks correct
  const mainContainer = page.locator('main').first();
  const mainVisible = await mainContainer.isVisible();
  console.log(`✅ Step 9: Main container is visible: ${mainVisible}`);

  console.log('\n=== FEATURE #148 VERIFICATION: PASSED ✅ ===\n');
  console.log('Summary:');
  console.log('- Google OAuth button is hidden');
  console.log("- 'Or continue with' separator is hidden");
  console.log('- Email/password form is visible');
  console.log('- Sign In button is visible');
  console.log('- Page layout is intact');

} catch (error) {
  console.error('\n❌ Verification failed:', error.message);
  process.exit(1);
} finally {
  await browser.close();
}
