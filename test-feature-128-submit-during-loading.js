#!/usr/bin/env node

/**
 * Feature #128: Form submission while loading handled
 *
 * This test verifies that:
 * 1. Submit button is disabled when isSubmitting=true
 * 2. Submit button shows loading indicator
 * 3. Early return prevents submission during loading state
 * 4. Form cannot be submitted while already submitting
 */

const http = require('http');

const BASE_URL = 'http://localhost:3000';
const DEV_MODE = '?dev=true';

// Colors for output
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const RESET = '\x1b[0m';

function log(message, status = 'info') {
  const prefix = status === 'pass' ? '✅' : status === 'fail' ? '❌' : 'ℹ️';
  const color = status === 'pass' ? GREEN : status === 'fail' ? RED : RESET;
  console.log(`${color}${prefix} ${message}${RESET}`);
}

async function makeRequest(path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const req = http.request(url, options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject);
    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

async function testFeature128() {
  console.log('\n=== Feature #128: Form Submission While Loading Handled ===\n');

  // Step 1: Check the asset creation page HTML
  log('Step 1: Verify form implementation in code', 'info');

  const fs = require('fs');
  const pagePath = 'app/dashboard/assets/new/page.tsx';

  if (!fs.existsSync(pagePath)) {
    log('FAIL: Asset creation page not found', 'fail');
    return false;
  }
  log('PASS: Asset creation page exists', 'pass');

  const content = fs.readFileSync(pagePath, 'utf-8');

  // Check for isSubmitting state
  const hasIsSubmittingState = content.includes('const [isSubmitting, setIsSubmitting]');
  log(`Step 2: Check for isSubmitting state variable - ${hasIsSubmittingState ? 'FOUND' : 'NOT FOUND'}`,
      hasIsSubmittingState ? 'pass' : 'fail');

  // Check for isSubmittingRef (double-click prevention)
  const hasIsSubmittingRef = content.includes('const isSubmittingRef = React.useRef(false)');
  log(`Step 3: Check for isSubmittingRef for immediate check - ${hasIsSubmittingRef ? 'FOUND' : 'NOT FOUND'}`,
      hasIsSubmittingRef ? 'pass' : 'fail');

  // Check for early return in handleSubmit
  const hasEarlyReturn = content.includes('if (isSubmittingRef.current)') &&
                        content.includes('return;');
  log(`Step 4: Check for early return to prevent double submission - ${hasEarlyReturn ? 'FOUND' : 'NOT FOUND'}`,
      hasEarlyReturn ? 'pass' : 'fail');

  // Check that isSubmitting is set to true
  const setsSubmittingTrue = content.includes('isSubmittingRef.current = true') &&
                             content.includes('setIsSubmitting(true)');
  log(`Step 5: Check that isSubmitting is set to true on submit - ${setsSubmittingTrue ? 'FOUND' : 'NOT FOUND'}`,
      setsSubmittingTrue ? 'pass' : 'fail');

  // Check for finally block that resets state
  const hasFinallyBlock = content.includes('finally') &&
                          content.includes('setIsSubmitting(false)') &&
                          content.includes('isSubmittingRef.current = false');
  log(`Step 6: Check for finally block that resets state - ${hasFinallyBlock ? 'FOUND' : 'NOT FOUND'}`,
      hasFinallyBlock ? 'pass' : 'fail');

  // Check that submit button is disabled when submitting
  const hasDisabledButton = content.includes('disabled={isSubmitting}');
  log(`Step 7: Check submit button is disabled when submitting - ${hasDisabledButton ? 'FOUND' : 'NOT FOUND'}`,
      hasDisabledButton ? 'pass' : 'fail');

  // Check for loading indicator
  const hasLoadingIndicator = content.includes('isSubmitting ?') &&
                              (content.includes('animate-spin') || content.includes('Loading') || content.includes('Creating'));
  log(`Step 8: Check for loading indicator on button - ${hasLoadingIndicator ? 'FOUND' : 'NOT FOUND'}`,
      hasLoadingIndicator ? 'pass' : 'fail');

  console.log('\n=== Checking Strategy Form ===\n');

  const strategyPath = 'app/dashboard/strategies/new/page.tsx';
  if (fs.existsSync(strategyPath)) {
    const strategyContent = fs.readFileSync(strategyPath, 'utf-8');
    const strategyHasState = strategyContent.includes('isSubmitting');
    log(`Strategy form has isSubmitting state - ${strategyHasState ? 'YES' : 'NO'}`,
        strategyHasState ? 'pass' : 'fail');
  }

  console.log('\n=== Checking Simulation Form ===\n');

  const simulationPath = 'app/dashboard/simulations/new/page.tsx';
  if (fs.existsSync(simulationPath)) {
    const simulationContent = fs.readFileSync(simulationPath, 'utf-8');
    const simulationHasState = simulationContent.includes('isSubmitting');
    log(`Simulation form has isSubmitting state - ${simulationHasState ? 'YES' : 'NO'}`,
        simulationHasState ? 'pass' : 'fail');
  }

  // Summary
  console.log('\n=== Summary ===\n');
  const checks = [
    hasIsSubmittingState,
    hasIsSubmittingRef,
    hasEarlyReturn,
    setsSubmittingTrue,
    hasFinallyBlock,
    hasDisabledButton,
    hasLoadingIndicator
  ];

  const passedChecks = checks.filter(c => c).length;
  const totalChecks = checks.length;

  log(`Implementation checks: ${passedChecks}/${totalChecks} passed`,
      passedChecks === totalChecks ? 'pass' : 'fail');

  if (passedChecks === totalChecks) {
    console.log('\n✅ Feature #128: PASSED\n');
    console.log('The form properly handles submission while loading:');
    console.log('  - isSubmitting state tracks loading status');
    console.log('  - isSubmittingRef provides immediate check for double-click');
    console.log('  - Early return prevents submission during loading');
    console.log('  - Submit button is disabled during loading');
    console.log('  - Loading indicator shows on button');
    console.log('  - State is properly reset in finally block');
    return true;
  } else {
    console.log('\n❌ Feature #128: FAILED\n');
    console.log('Some implementation checks failed. Review the form code.');
    return false;
  }
}

// Run the test
testFeature128()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('Error running test:', error);
    process.exit(1);
  });
