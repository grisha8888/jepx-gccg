#!/usr/bin/env node

/**
 * Feature #159: Navigation Routes Test
 *
 * Tests all main navigation routes to ensure they work correctly
 */

import { chromium } from 'playwright';

const BASE_URL = process.env.APP_URL || 'http://localhost:3002';

const routes = [
  { path: '/', expectedStatus: 200, description: 'Homepage/Login' },
  { path: '/dashboard', expectedStatus: 307, description: 'Dashboard (protected)' },
  { path: '/dashboard/prices', expectedStatus: 307, description: 'Prices (protected)' },
  { path: '/dashboard/demand', expectedStatus: 307, description: 'Demand (protected)' },
  { path: '/dashboard/weather', expectedStatus: 307, description: 'Weather (protected)' },
  { path: '/dashboard/assets', expectedStatus: 307, description: 'Assets (protected)' },
  { path: '/dashboard/strategies', expectedStatus: 307, description: 'Strategies (protected)' },
  { path: '/dashboard/simulations', expectedStatus: 307, description: 'Simulations (protected)' },
  { path: '/dashboard/settings', expectedStatus: 307, description: 'Settings (protected)' },
];

async function main() {
  console.log('🧪 Feature #159: Navigation Routes Test');
  console.log(`📍 Testing: ${BASE_URL}\n`);

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  let passed = 0;
  let failed = 0;

  for (const route of routes) {
    try {
      console.log(`Testing ${route.path}...`);

      const response = await page.goto(`${BASE_URL}${route.path}`, {
        waitUntil: 'networkidle',
      });

      const actualStatus = response.status();
      const statusMatch = actualStatus === route.expectedStatus;

      if (statusMatch) {
        console.log(`  ✅ ${route.description}`);
        console.log(`     Status: ${actualStatus} (expected ${route.expectedStatus})`);
        passed++;
      } else {
        console.log(`  ❌ ${route.description}`);
        console.log(`     Status: ${actualStatus} (expected ${route.expectedStatus})`);
        failed++;
      }

      // Check for console errors
      const errors = [];
      page.on('console', msg => {
        if (msg.type() === 'error') {
          errors.push(msg.text());
        }
      });

      await page.waitForTimeout(500);

      if (errors.length > 0) {
        console.log(`  ⚠️  Console errors detected: ${errors.length}`);
      }

    } catch (error) {
      console.log(`  ❌ ${route.description}`);
      console.log(`     Error: ${error.message}`);
      failed++;
    }
  }

  await browser.close();

  console.log('\n' + '='.repeat(60));
  console.log('📊 ROUTE TEST SUMMARY');
  console.log('='.repeat(60));
  console.log(`✅ Passed: ${passed}/${routes.length}`);
  console.log(`❌ Failed: ${failed}/${routes.length}`);
  console.log(`📈 Success Rate: ${((passed / routes.length) * 100).toFixed(1)}%`);

  if (failed > 0) {
    console.log('\n❌ Some routes failed tests');
    process.exit(1);
  } else {
    console.log('\n✅ ALL ROUTES PASSED! All navigation routes work correctly.');
    process.exit(0);
  }
}

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
