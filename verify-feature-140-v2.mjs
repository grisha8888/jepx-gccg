#!/usr/bin/env node

/**
 * Feature #140 Verification Script (Simplified)
 * Feature: List all user's strategies
 *
 * This script verifies the strategies page functionality
 */

import { chromium } from 'playwright';

async function verifyFeature140() {
  console.log('=== Feature #140 Verification ===');
  console.log('Feature: List all user\'s strategies\n');

  const browser = await chromium.launch({ headless: false, slowMo: 500 });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    // Set up console logging
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log(`  Console error: ${msg.text()}`);
      }
    });

    // Step 1: Navigate to strategies page directly (will redirect to login if needed)
    console.log('✓ Step 1: Navigate to strategies page');
    await page.goto('http://localhost:3000/dashboard/strategies?dev=true', { waitUntil: 'networkidle' });
    await page.screenshot({ path: 'feature-140-strategies-page.png', fullPage: true });
    console.log('  Screenshot saved: feature-140-strategies-page.png');

    // Check if we're on strategies page or were redirected
    const currentUrl = page.url();
    console.log(`  Current URL: ${currentUrl}`);

    if (currentUrl.includes('/dashboard/strategies')) {
      console.log('  ✓ On strategies page');
    } else if (currentUrl.includes('/dev-login')) {
      console.log('  ⚠ Redirected to dev-login, clicking login button...');

      // Wait for React to hydrate
      await page.waitForTimeout(2000);

      // Try clicking the button
      const button = await page.$('button');
      if (button) {
        await button.click();
        await page.waitForTimeout(3000);

        // Navigate to strategies again after login
        await page.goto('http://localhost:3000/dashboard/strategies?dev=true', { waitUntil: 'networkidle' });
        await page.screenshot({ path: 'feature-140-after-login.png', fullPage: true });
      }
    }

    // Step 2: Check page title
    console.log('\n✓ Step 2: Check page title');
    const titleElement = await page.$('h1');
    if (titleElement) {
      const title = await titleElement.textContent();
      console.log(`  Page title: "${title}"`);
    }

    // Step 3: Check for strategies or empty state
    console.log('\n✓ Step 3: Check content');
    const strategies = await page.$$('.grid.gap-4 > div');
    const noStrategiesText = await page.$('text=No Strategies Yet');

    if (strategies.length > 0) {
      console.log(`  Found ${strategies.length} strategy cards`);

      // Get details from first card
      const firstCardText = await strategies[0].textContent();
      console.log(`  First card preview: ${firstCardText.substring(0, 80)}...`);
    } else if (noStrategiesText) {
      console.log('  Empty state message displayed');
    } else {
      console.log('  No content detected');
    }

    // Step 4: Check for search functionality
    console.log('\n✓ Step 4: Check for search input');
    const searchInput = await page.$('input[placeholder*="Search"]');
    if (searchInput) {
      const placeholder = await searchInput.getAttribute('placeholder');
      console.log(`  Search input found: "${placeholder}"`);
    } else {
      console.log('  Search input not found (may be hidden with no strategies)');
    }

    // Step 5: Check for create button
    console.log('\n✓ Step 5: Check for create button');
    const createButton = await page.$('a:has-text("Create"), button:has-text("Create")');
    if (createButton) {
      console.log('  Create button found');
    }

    // Step 6: Final verification
    console.log('\n✓ Step 6: Final verification');
    const pageText = await page.textContent('body');

    const checks = {
      hasPageTitle: pageText.includes('Trading Strategies'),
      hasCreateButton: pageText.includes('Create'),
      hasSearchOrContent: pageText.includes('Search') || strategies.length > 0,
    };

    console.log('  Verification checks:');
    console.log(`    - Page title "Trading Strategies": ${checks.hasPageTitle ? '✓' : '✗'}`);
    console.log(`    - Create button present: ${checks.hasCreateButton ? '✓' : '✗'}`);
    console.log(`    - Search or content: ${checks.hasSearchOrContent ? '✓' : '✗'}`);

    const allPassed = Object.values(checks).every(v => v);

    if (allPassed) {
      console.log('\n=== Feature #140 Verification: PASSED ✅ ===');
    } else {
      console.log('\n=== Feature #140 Verification: FAILED ❌ ===');
    }

  } catch (error) {
    console.error('\n❌ Verification failed:', error.message);
    await page.screenshot({ path: 'feature-140-error.png' });
    throw error;
  } finally {
    await browser.close();
  }
}

verifyFeature140().catch(console.error);
