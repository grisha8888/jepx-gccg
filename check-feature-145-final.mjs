#!/usr/bin/env node
/**
 * Verification script for Feature #145: Add login form validation for email format
 */

import { chromium } from 'playwright';
import { execSync } from 'child_process';
import { join } from 'path';
import { existsSync } from 'fs';

const PAGE_URL = 'http://localhost:3000';
const SCREENSHOT_DIR = join(process.cwd(), 'verification-screenshots-feature-145');

async function setupBrowser() {
  console.log('🚀 Launching browser...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  });
  const page = await context.newPage();

  // Monitor console
  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.error('❌ Browser error:', msg.text());
    }
  });

  return { browser, page };
}

async function testInvalidEmail(page, email, testName) {
  console.log(`\n📧 Test: ${testName}`);
  console.log(`   Email: "${email}"`);

  // Navigate to fresh page
  await page.goto(PAGE_URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('input[type="email"]', { timeout: 5000 });

  // Fill form
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', 'test123');

  // Intercept navigation to prevent actual submission
  page.on('request', request => {
    const url = request.url();
    if (url.includes('/api/auth') || url.includes('/dashboard')) {
      console.log(`   🚫 Blocked navigation to: ${url}`);
      request.abort();
    }
  });

  // Click submit button
  await page.click('button[type="submit"]');

  // Wait a bit for validation to run
  await page.waitForTimeout(500);

  // Check for error message
  const errorElement = await page.$('p.text-destructive');
  const errorText = errorElement ? await errorElement.textContent() : '';

  // Check for destructive border
  const inputElement = await page.$('input[type="email"]');
  const hasDestructiveBorder = inputElement ?
    await inputElement.evaluate(el => el.classList.contains('border-destructive')) :
    false;

  console.log(`   Error shown: ${errorElement ? 'YES' : 'NO'}`);
  if (errorText) console.log(`   Message: "${errorText.trim()}"`);
  console.log(`   Red border: ${hasDestructiveBorder ? 'YES' : 'NO'}`);

  // Take screenshot
  const screenshotPath = join(SCREENSHOT_DIR, `${testName.replace(/\s+/g, '_')}.png`);
  await page.screenshot({ path: screenshotPath });
  console.log(`   📸 Screenshot: ${screenshotPath}`);

  return errorElement !== null || hasDestructiveBorder;
}

async function testValidEmail(page, email, testName) {
  console.log(`\n✅ Test: ${testName}`);
  console.log(`   Email: "${email}"`);

  // Navigate to fresh page
  await page.goto(PAGE_URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('input[type="email"]', { timeout: 5000 });

  // Fill form
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', 'test123');

  // Intercept navigation
  page.on('request', request => {
    const url = request.url();
    if (url.includes('/api/auth') || url.includes('/dashboard')) {
      request.abort();
    }
  });

  // Click submit button
  await page.click('button[type="submit"]');
  await page.waitForTimeout(500);

  // Check that NO error is shown
  const errorElement = await page.$('p.text-destructive');
  const hasDestructiveBorder = await page.$eval('input[type="email"]',
    el => el.classList.contains('border-destructive')).catch(() => false);

  console.log(`   Error shown: ${errorElement ? 'NO (should be none)' : 'NO ✓'}`);
  console.log(`   Red border: ${hasDestructiveBorder ? 'NO (should be none)' : 'NO ✓'}`);

  return errorElement === null && !hasDestructiveBorder;
}

async function runTests() {
  console.log('='.repeat(70));
  console.log('FEATURE #145 VERIFICATION: Email Format Validation');
  console.log('='.repeat(70));

  // Create screenshot directory
  if (!existsSync(SCREENSHOT_DIR)) {
    execSync(`mkdir -p "${SCREENSHOT_DIR}"`);
  }

  const { browser, page } = await setupBrowser();

  try {
    let passCount = 0;
    let failCount = 0;

    // Test invalid emails
    const invalidTests = [
      { email: 'test@', name: 'missing_domain' },
      { email: 'testexample.com', name: 'missing_at' },
      { email: 'test@@example.com', name: 'double_at' },
      { email: '', name: 'empty' },
    ];

    for (const test of invalidTests) {
      const passed = await testInvalidEmail(page, test.email, test.name);
      if (passed) passCount++;
      else failCount++;
    }

    // Test valid emails
    const validTests = [
      { email: 'test@example.com', name: 'valid_standard' },
      { email: 'user@mail.example.com', name: 'valid_subdomain' },
    ];

    for (const test of validTests) {
      const passed = await testValidEmail(page, test.email, test.name);
      if (passed) passCount++;
      else failCount++;
    }

    // Summary
    console.log('\n' + '='.repeat(70));
    console.log('SUMMARY');
    console.log('='.repeat(70));
    console.log(`Total: ${invalidTests.length + validTests.length}`);
    console.log(`✅ Passed: ${passCount}`);
    console.log(`❌ Failed: ${failCount}`);
    console.log(`Rate: ${((passCount / (invalidTests.length + validTests.length)) * 100).toFixed(1)}%`);

    return failCount === 0;

  } finally {
    await browser.close();
  }
}

runTests().then(success => {
  process.exit(success ? 0 : 1);
});
