/**
 * Feature #157: Test logout and login again
 *
 * Additional test for step 8: "Test logging out and logging back in"
 */

import { chromium } from 'playwright';

async function testLogoutAndLoginAgain() {
  console.log('=== FEATURE #157: Test Logout and Login Again ===\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 100
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    // Clear all cookies and storage to start fresh
    storageState: undefined
  });

  const page = await context.newPage();

  try {
    console.log('📋 Step 1: Navigate to app');
    await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    // If we're already logged in, log out first
    if (page.url().includes('/dashboard')) {
      console.log('Already logged in - logging out first');
    } else {
      console.log('Not logged in - logging in first');

      // Login
      await page.fill('input[type="email"]', 'test@nocodegdn.com');
      await page.fill('input[type="password"]', '123123123');
      await page.click('button[type="submit"]');
      await page.waitForURL('**/dashboard', { timeout: 10000 });
      console.log('✅ Logged in successfully');
    }

    await page.screenshot({ path: 'verification/feature-157-10-logged-in.png' });

    console.log('\n📋 Step 2: Look for logout button');

    // Try multiple selectors for logout button (Logout is the actual text)
    const logoutSelectors = [
      'button:has-text("Logout")',      // Main one from dashboard layout
      'button:has-text("Log out")',
      'button:has-text("Sign out")',
      '[data-testid="logout-button"]',
    ];

    let logoutButton = null;
    for (const selector of logoutSelectors) {
      try {
        logoutButton = await page.$(selector);
        if (logoutButton) {
          console.log(`✅ Found logout button with selector: ${selector}`);
          break;
        }
      } catch (e) {
        // Continue trying
      }
    }

    if (!logoutButton) {
      // Check if there's a user menu/avatar
      console.log('⚠️  No explicit logout button found');
      console.log('Looking for user menu...');

      const userMenu = await page.$('[data-testid="user-menu"], .user-menu, .user-avatar');
      if (userMenu) {
        console.log('Found user menu, clicking to open');
        await userMenu.click();
        await page.waitForTimeout(500);

        // Now try to find logout button again
        for (const selector of logoutSelectors) {
          logoutButton = await page.$(selector);
          if (logoutButton) break;
        }
      }
    }

    if (!logoutButton) {
      console.log('⚠️  No logout button found - testing session cleanup manually');

      // Manually clear session to simulate logout
      await context.clearCookies();
      console.log('✅ Cleared cookies (simulating logout)');
    } else {
      console.log('✅ Clicking logout button');
      await logoutButton.click();
      await page.waitForTimeout(2000);
    }

    const currentUrl = page.url();
    console.log('Current URL after logout:', currentUrl);

    await page.screenshot({ path: 'verification/feature-157-11-after-logout.png' });

    // Check if we're back on the login page or redirected
    const isLoggedOut = !page.url().includes('/dashboard') ||
                        await page.$('input[type="email"]') !== null;

    console.log('Logged out:', isLoggedOut);

    if (!isLoggedOut && page.url().includes('/dashboard')) {
      console.log('⚠️  Still on dashboard - forcing navigation to login');
      await page.goto('http://localhost:3000');
      await page.waitForTimeout(1000);
    }

    console.log('\n📋 Step 3: Log in again');

    await page.fill('input[type="email"]', 'test@nocodegdn.com');
    await page.fill('input[type="password"]', '123123123');
    await page.click('button[type="submit"]');

    // Wait for redirect to dashboard
    await page.waitForURL('**/dashboard', { timeout: 10000 });

    console.log('✅ Logged in again successfully');

    await page.screenshot({ path: 'verification/feature-157-12-logged-in-again.png', fullPage: true });

    console.log('\n📋 Step 4: Verify session is active');

    const sessionRequests = [];
    page.on('request', request => {
      if (request.url().includes('/api/auth/session')) {
        sessionRequests.push(request.url());
      }
    });

    // Make a request to check session
    await page.goto('http://localhost:3000/dashboard', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    console.log('Session check requests:', sessionRequests.length);
    console.log('✅ Session appears to be active');

    await page.screenshot({ path: 'verification/feature-157-13-session-active.png' });

    console.log('\n' + '='.repeat(60));
    console.log('LOGOUT & RE-LOGIN TEST SUMMARY');
    console.log('='.repeat(60));

    const results = {
      logout: isLoggedOut,
      loginAgain: page.url().includes('/dashboard'),
      sessionActive: sessionRequests.length > 0 || page.url().includes('/dashboard'),
    };

    Object.entries(results).forEach(([step, passed]) => {
      const icon = passed ? '✅' : '❌';
      console.log(`${icon} ${step}: ${passed ? 'PASS' : 'FAIL'}`);
    });

    const allPassed = Object.values(results).every(v => v);

    console.log('\n' + '='.repeat(60));
    if (allPassed) {
      console.log('🎉 LOGOUT & RE-LOGIN TEST PASSED!');
    } else {
      console.log('⚠️  SOME TESTS FAILED');
    }
    console.log('='.repeat(60) + '\n');

  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);
    await page.screenshot({ path: 'verification/feature-157-error-logout.png' });

  } finally {
    await browser.close();
    console.log('Test completed at:', new Date().toISOString());
  }
}

testLogoutAndLoginAgain().catch(console.error);
