#!/usr/bin/env node

/**
 * Feature #159: Final Application Smoke Test
 *
 * This script performs a comprehensive smoke test of the entire application
 * to verify production readiness.
 */

import { chromium } from 'playwright';

const BASE_URL = process.env.APP_URL || 'http://localhost:3002';

const tests = {
  passed: [],
  failed: [],
};

async function test(name, fn) {
  try {
    await fn();
    tests.passed.push(name);
    console.log(`✅ ${name}`);
  } catch (error) {
    tests.failed.push({ name, error: error.message });
    console.error(`❌ ${name}: ${error.message}`);
  }
}

async function main() {
  console.log('🧪 Feature #159: Final Application Smoke Test');
  console.log(`📍 Testing: ${BASE_URL}\n`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  // Track console errors
  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  // Test 1: Homepage loads
  await test('Test 1: Homepage loads without errors', async () => {
    const response = await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    if (response.status() !== 200) {
      throw new Error(`Expected 200, got ${response.status()}`);
    }
  });

  // Test 2: Login form is visible
  await test('Test 2: Login form is visible', async () => {
    const emailInput = await page.$('input[type="email"]');
    const passwordInput = await page.$('input[type="password"]');
    const submitButton = await page.$('button[type="submit"]');

    if (!emailInput) throw new Error('Email input not found');
    if (!passwordInput) throw new Error('Password input not found');
    if (!submitButton) throw new Error('Submit button not found');
  });

  // Test 3: Protected route redirects
  await test('Test 3: Protected route redirects to login', async () => {
    const response = await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle' });
    // Should redirect to home (/) which is login page
    const url = page.url();
    if (!url.endsWith('/') && !url.endsWith('/login')) {
      throw new Error(`Expected redirect to login, got ${url}`);
    }
  });

  // Test 4: No console errors on homepage
  await test('Test 4: No console errors on homepage', async () => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000); // Wait for any delayed errors
    if (consoleErrors.length > 0) {
      throw new Error(`Console errors detected: ${consoleErrors.join(', ')}`);
    }
  });

  // Test 5: Page title is correct
  await test('Test 5: Page title is correct', async () => {
    await page.goto(BASE_URL);
    const title = await page.title();
    if (!title.includes('JEPX')) {
      throw new Error(`Expected title to contain 'JEPX', got: ${title}`);
    }
  });

  // Test 6: Meta description present
  await test('Test 6: Meta description is present', async () => {
    const description = await page.$('meta[name="description"]');
    if (!description) {
      throw new Error('Meta description not found');
    }
    const content = await description.getAttribute('content');
    if (!content || content.length === 0) {
      throw new Error('Meta description is empty');
    }
  });

  // Test 7: Favicon is present
  await test('Test 7: Favicon is present', async () => {
    const favicon = await page.$('link[rel="icon"]');
    if (!favicon) {
      throw new Error('Favicon not found');
    }
  });

  // Test 8: Viewport is responsive
  await test('Test 8: Page is responsive', async () => {
    await page.setViewportSize({ width: 375, height: 667 }); // Mobile
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const bodyVisible = await page.$('main');
    if (!bodyVisible) {
      throw new Error('Main content not visible on mobile');
    }
  });

  // Test 9: All critical CSS loads
  await test('Test 9: Critical CSS loads', async () => {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const stylesheets = await page.$$('link[rel="stylesheet"]');
    if (stylesheets.length === 0) {
      throw new Error('No stylesheets loaded');
    }
  });

  // Test 10: JavaScript bundles load
  await test('Test 10: JavaScript bundles load', async () => {
    await page.goto(BASE_URL, { waitUntil: 'load' });
    const scripts = await page.$$('script[src]');
    if (scripts.length === 0) {
      throw new Error('No JavaScript bundles loaded');
    }
  });

  await browser.close();

  // Print summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 TEST SUMMARY');
  console.log('='.repeat(60));
  console.log(`✅ Passed: ${tests.passed.length}`);
  console.log(`❌ Failed: ${tests.failed.length}`);
  console.log(`📈 Success Rate: ${((tests.passed.length / (tests.passed.length + tests.failed.length)) * 100).toFixed(1)}%`);

  if (tests.failed.length > 0) {
    console.log('\n❌ Failed Tests:');
    tests.failed.forEach(({ name, error }) => {
      console.log(`  - ${name}: ${error}`);
    });
    process.exit(1);
  } else {
    console.log('\n✅ ALL TESTS PASSED! Feature #159 verified.');
    process.exit(0);
  }
}

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
