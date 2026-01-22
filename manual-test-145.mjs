#!/usr/bin/env node
/**
 * Manual test for Feature #145
 */

import { chromium } from 'playwright';

async function manualTest() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newContext().then(c => c.newPage());

  await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });
  await page.waitForSelector('input[type="email"]');

  console.log('\n🔍 Manual Testing Mode');
  console.log('========================\n');
  console.log('1. Try entering an invalid email (e.g., "test@")');
  console.log('2. Click the Sign In button');
  console.log('3. Check if validation error appears\n');
  console.log('Press Ctrl+C to exit when done...\n');

  // Keep browser open
  await new Promise(() => {});
}

manualTest();
