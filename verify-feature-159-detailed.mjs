#!/usr/bin/env node

import { chromium } from 'playwright';

const BASE_URL = process.env.APP_URL || 'http://localhost:3002';

async function main() {
  console.log('🔍 Investigating 404 errors...\n');

  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  // Track all network requests
  const requests = [];
  page.on('request', request => {
    requests.push({ url: request.url(), method: request.method() });
  });

  // Track failed responses
  const failures = [];
  page.on('response', response => {
    if (response.status() >= 400) {
      failures.push({
        url: response.url(),
        status: response.status(),
        statusText: response.statusText(),
      });
    }
  });

  // Track console messages
  const consoleMessages = [];
  page.on('console', msg => {
    consoleMessages.push({
      type: msg.type(),
      text: msg.text(),
    });
  });

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  console.log('📋 Failed Requests:');
  if (failures.length === 0) {
    console.log('  ✅ No failed requests detected');
  } else {
    failures.forEach(({ url, status, statusText }) => {
      // Filter out common non-critical 404s
      if (url.includes('favicon') || url.includes('ads') || url.includes('analytics')) {
        console.log(`  ⚠️  [IGNORED] ${status} ${statusText}: ${url.substring(0, 100)}`);
      } else {
        console.log(`  ❌ [CRITICAL] ${status} ${statusText}: ${url.substring(0, 100)}`);
      }
    });
  }

  console.log('\n📋 Console Messages:');
  const errors = consoleMessages.filter(m => m.type === 'error');
  if (errors.length === 0) {
    console.log('  ✅ No console errors');
  } else {
    errors.forEach(({ text }) => {
      console.log(`  ❌ ${text.substring(0, 200)}`);
    });
  }

  await browser.close();
  console.log('\n✅ Investigation complete');
}

main().catch(console.error);
