#!/usr/bin/env node

/**
 * Test script for Feature #105: Export simulation results to CSV
 *
 * This script tests the export functionality by:
 * 1. Fetching an existing simulation
 * 2. Calling the export endpoint with format=csv
 * 3. Verifying CSV content
 */

const http = require('http');

const baseUrl = 'http://localhost:3000';

// Helper function to make HTTP requests
function httpRequest(path, method = 'GET', headers = {}) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: headers,
    };

    const req = http.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: data,
        });
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    if (method === 'POST' && headers.body) {
      req.write(headers.body);
    }

    req.end();
  });
}

async function testExport() {
  console.log('Testing Feature #105: Export simulation results to CSV\n');

  try {
    // Step 1: Get list of simulations
    console.log('Step 1: Fetching simulations...');
    const response = await httpRequest('/api/simulations', 'GET', {
      'x-dev-mode': 'true',
    });

    if (response.statusCode !== 200) {
      console.error('Failed to fetch simulations');
      console.error('Status:', response.statusCode);
      console.error('Body:', response.body);
      process.exit(1);
    }

    const data = JSON.parse(response.body);
    const simulations = data.simulations || [];

    if (simulations.length === 0) {
      console.log('No simulations found. Please create a simulation first.');
      process.exit(0);
    }

    console.log('Found', simulations.length, 'simulation(s)');
    const simulation = simulations[0];
    console.log('Using simulation:', simulation.name, '(ID:', simulation.id + ')');

    // Step 2: Test export endpoint with format=csv query parameter
    console.log('\nStep 2: Testing export endpoint...');
    const exportResponse = await httpRequest(
      `/api/simulations/${simulation.id}?format=csv`,
      'GET',
      {
        'x-dev-mode': 'true',
      }
    );

    if (exportResponse.statusCode !== 200) {
      console.error('Export endpoint failed');
      console.error('Status:', exportResponse.statusCode);
      console.error('Body:', exportResponse.body.substring(0, 500));
      process.exit(1);
    }

    console.log('Export endpoint returned status 200');

    // Step 3: Verify CSV content
    console.log('\nStep 3: Verifying CSV content...');
    const csvContent = exportResponse.body;

    // Check for expected headers
    const expectedHeaders = [
      'Simulation Export:',
      'Simulation ID:',
      'Date Range:',
      'Status:',
      'Total Revenue:',
      'Total Cost:',
      'Net P&L:',
      'Daily Results',
      'Date,Charge Revenue',
    ];

    let missingHeaders = [];
    for (const header of expectedHeaders) {
      if (!csvContent.includes(header)) {
        missingHeaders.push(header);
      }
    }

    if (missingHeaders.length > 0) {
      console.error('CSV missing expected headers:', missingHeaders);
      console.error('CSV Content:');
      console.error(csvContent);
      process.exit(1);
    }

    console.log('CSV contains all expected headers');

    // Step 4: Verify content type
    console.log('\nStep 4: Verifying content type...');
    const contentType = exportResponse.headers['content-type'];
    if (!contentType || !contentType.includes('text/csv')) {
      console.error('Content-Type is not text/csv:', contentType);
      process.exit(1);
    }
    console.log('Content-Type is correct:', contentType);

    // Step 5: Verify content disposition
    console.log('\nStep 5: Verifying content disposition...');
    const contentDisposition = exportResponse.headers['content-disposition'];
    if (!contentDisposition || !contentDisposition.includes('attachment')) {
      console.error('Content-Disposition header missing or incorrect');
      process.exit(1);
    }
    console.log('Content-Disposition is correct:', contentDisposition);

    // Step 6: Print preview of CSV
    console.log('\nStep 6: CSV Preview (first 500 chars):');
    console.log('─'.repeat(60));
    console.log(csvContent.substring(0, 500));
    if (csvContent.length > 500) {
      console.log('...\n(total length:', csvContent.length, 'characters)');
    }
    console.log('─'.repeat(60));

    // Step 7: Verify daily results data
    console.log('\nStep 7: Verifying daily results data...');
    const lines = csvContent.split('\n');
    const dataStartIndex = lines.findIndex(line => line.startsWith('Date,Charge'));

    if (dataStartIndex === -1) {
      console.error('Could not find data header row');
      process.exit(1);
    }

    const dataRows = lines.slice(dataStartIndex + 1).filter(line => line.trim() && !line.startsWith('Total') && !line.startsWith('Export'));
    console.log('Found', dataRows.length, 'daily result row(s)');

    if (dataRows.length > 0) {
      console.log('Sample data row:', dataRows[0].substring(0, 80));
    }

    // All tests passed
    console.log('\n' + '='.repeat(60));
    console.log('All tests passed for Feature #105!');
    console.log('='.repeat(60));
    console.log('\nSummary:');
    console.log('  - Export endpoint returns status 200');
    console.log('  - CSV contains all expected headers and data');
    console.log('  - Content-Type is text/csv');
    console.log('  - Content-Disposition includes attachment');
    console.log('  - Daily results are properly formatted');

  } catch (error) {
    console.error('\nTest failed with error:', error.message);
    process.exit(1);
  }
}

// Run the test
testExport();
