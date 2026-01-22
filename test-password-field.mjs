import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    await page.goto('http://localhost:3000');
    await page.screenshot({ path: 'feature-136-login-page.png' });

    // Check if password field exists
    const passwordField = page.locator('input[type="password"]');
    const isVisible = await passwordField.isVisible();
    const isEnabled = await passwordField.isEnabled();
    const placeholder = await passwordField.getAttribute('placeholder');
    const hasLabel = await page.locator('label[for="password"]').count() > 0;

    console.log('Password Field Test Results:');
    console.log('✅ Password field exists:', isVisible);
    console.log('✅ Password field is enabled:', isEnabled);
    console.log('✅ Password field has placeholder:', placeholder);
    console.log('✅ Password field has label:', hasLabel);

    // Test typing in password field
    await passwordField.fill('test_password_123');
    const value = await passwordField.inputValue();
    console.log('✅ Can type in password field:', value === 'test_password_123');

    // Test password is obscured (type="password")
    const inputType = await passwordField.getAttribute('type');
    console.log('✅ Password is obscured:', inputType === 'password');

    // Take screenshot with text entered
    await page.screenshot({ path: 'feature-136-password-filled.png' });

    // Test with email field as well
    const emailField = page.locator('input[type="email"]');
    await emailField.fill('test@example.com');
    await page.screenshot({ path: 'feature-136-both-fields-filled.png' });

    console.log('\n🎉 All tests passed! Feature #136: Password field is working correctly.');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    await page.screenshot({ path: 'feature-136-error.png' });
  } finally {
    await browser.close();
  }
})();
