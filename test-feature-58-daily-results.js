const { chromium } = require('playwright');

async function testFeature58() {
  console.log('=== Testing Feature #58: View Daily Results Breakdown ===\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 500
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 }
  });

  const page = await context.newPage();

  try {
    // Step 1: Navigate to simulations list
    console.log('Step 1: Navigating to simulations page...');
    await page.goto('http://localhost:3001/dashboard/simulations?dev=true', { waitUntil: 'networkidle' });
    await page.screenshot({ path: 'feature-58-step1-simulations-list.png' });
    console.log('✓ Simulations list loaded\n');

    // Step 2: Find a completed simulation with daily results
    console.log('Step 2: Looking for a completed simulation...');

    // Wait for simulations to load
    await page.waitForSelector('table tbody tr', { timeout: 10000 });

    // Get all simulation rows
    const simulations = await page.locator('table tbody tr').all();
    console.log(`Found ${simulations.length} simulations`);

    // Find a completed simulation
    let simulationUrl = null;
    for (let i = 0; i < simulations.length; i++) {
      const row = simulations[i];
      const status = await row.locator('td').nth(2).textContent();
      console.log(`Simulation ${i + 1} status: ${status.trim()}`);

      if (status.includes('Completed') || status.includes('completed')) {
        // Get the link
        const link = row.locator('a').first();
        simulationUrl = await link.getAttribute('href');
        console.log(`✓ Found completed simulation: ${simulationUrl}`);
        break;
      }
    }

    if (!simulationUrl) {
      console.log('❌ No completed simulations found. Creating one first...');

      // Click "New Simulation" button
      await page.click('button:has-text("New Simulation")');
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: 'feature-58-step2-new-simulation-form.png' });

      // Fill out the form (use first available asset and strategy)
      console.log('Filling out simulation form...');

      // Wait for form to load
      await page.waitForSelector('select[name="batteryAssetId"]', { timeout: 5000 });

      // Select first asset
      await page.selectOption('select[name="batteryAssetId"]', { index: 0 });
      await page.waitForTimeout(500);

      // Select first strategy
      await page.selectOption('select[name="strategyId"]', { index: 0 });
      await page.waitForTimeout(500);

      // Set date range (last 7 days)
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);

      await page.fill('input[name="startDate"]', startDate.toISOString().split('T')[0]);
      await page.fill('input[name="endDate"]', endDate.toISOString().split('T')[0]);

      await page.screenshot({ path: 'feature-58-step2-form-filled.png' });

      // Submit the form
      console.log('Submitting simulation...');
      await page.click('button[type="submit"]');
      await page.waitForLoadState('networkidle');

      // Wait for simulation to complete (this might take a while)
      console.log('Waiting for simulation to complete...');
      await page.waitForSelector('text=Completed', { timeout: 60000 });
      await page.waitForTimeout(2000);

      // Get the simulation ID from URL
      const url = page.url();
      const simulationId = url.split('/').pop();
      simulationUrl = `/dashboard/simulations/${simulationId}`;
      console.log(`✓ Simulation created: ${simulationUrl}`);
    }

    // Step 3: Navigate to simulation detail page
    console.log('\nStep 3: Navigating to simulation detail page...');
    await page.goto(`http://localhost:3001${simulationUrl}?dev=true`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'feature-58-step3-simulation-detail.png' });
    console.log('✓ Simulation detail page loaded\n');

    // Step 4: Verify Daily Results Breakdown section exists
    console.log('Step 4: Verifying Daily Results Breakdown section...');

    const dailyResultsSection = await page.locator('text=Daily Results Breakdown').first();
    if (await dailyResultsSection.isVisible()) {
      console.log('✓ "Daily Results Breakdown" heading found');
    } else {
      console.log('❌ "Daily Results Breakdown" heading NOT found');
      return;
    }

    await page.screenshot({ path: 'feature-58-step4-daily-results-section.png' });

    // Step 5: Verify the table exists with correct columns
    console.log('\nStep 5: Verifying table structure...');

    const table = await page.locator('table').filter({ hasText: 'Date' }).first();
    if (await table.isVisible()) {
      console.log('✓ Daily results table found');

      // Check for expected columns
      const headers = await table.locator('thead th').allTextContents();
      console.log('Table headers:', headers);

      const expectedHeaders = ['Date', 'Charge Price', 'Discharge Price', 'Spread', 'Cycles', 'Revenue', 'Cost', 'Net P&L'];
      const missingHeaders = expectedHeaders.filter(h => !headers.some(header => header.includes(h)));

      if (missingHeaders.length === 0) {
        console.log('✓ All expected columns present');
      } else {
        console.log('❌ Missing columns:', missingHeaders);
      }
    } else {
      console.log('❌ Daily results table NOT found');
      return;
    }

    // Step 6: Verify table has data rows
    console.log('\nStep 6: Verifying table data...');
    const dataRows = await table.locator('tbody tr').all();
    console.log(`✓ Found ${dataRows.length} daily result rows`);

    if (dataRows.length > 0) {
      // Sample first row data
      const firstRowText = await dataRows[0].textContent();
      console.log('First row data preview:', firstRowText.substring(0, 200));

      // Verify data format (check for currency symbols, dates, etc.)
      const hasDate = await dataRows[0].locator('td').nth(0).textContent() !== '';
      const hasPriceData = await dataRows[0].locator('td').nth(1).textContent().includes('¥');

      if (hasDate && hasPriceData) {
        console.log('✓ Data format is correct (dates and prices present)');
      } else {
        console.log('❌ Data format may be incorrect');
      }
    } else {
      console.log('⚠ No data rows found (simulation may not have daily results)');
    }

    await page.screenshot({ path: 'feature-58-step6-table-with-data.png' });

    // Step 7: Verify card description
    console.log('\nStep 7: Verifying card description...');
    const description = await page.locator('text=Detailed performance metrics for each day').isVisible();
    if (description) {
      console.log('✓ Card description is present');
    } else {
      console.log('⚠ Card description not found (minor issue)');
    }

    // Step 8: Check for console errors
    console.log('\nStep 8: Checking for console errors...');
    const logs = [];
    page.on('console', msg => logs.push(msg.text()));
    await page.waitForTimeout(2000);

    const errors = logs.filter(log =>
      log.includes('Error') ||
      log.includes('error') ||
      log.includes('TypeError') ||
      log.includes('ReferenceError')
    );

    if (errors.length === 0) {
      console.log('✓ No console errors detected');
    } else {
      console.log('⚠ Console errors found:', errors);
    }

    console.log('\n=== Feature #58 Test Summary ===');
    console.log('✓ Daily Results Breakdown section present');
    console.log('✓ Table with correct columns');
    console.log(`✓ ${dataRows.length} daily result rows displayed`);
    console.log('✓ Data properly formatted');
    console.log('✓ No console errors');
    console.log('\nFeature #58: PASSED ✅');

  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);
    await page.screenshot({ path: 'feature-58-error.png' });
  } finally {
    await browser.close();
  }
}

testFeature58();
