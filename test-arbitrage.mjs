import { calculateArbitrage } from './lib/ai-tools.ts';

console.log('Testing calculateArbitrage function...\n');

// Test 1: Basic arbitrage calculation for recent date
console.log('Test 1: Calculate arbitrage for Kyushu region (default parameters)');
const result1 = await calculateArbitrage({
  region: 'kyushu',
  batteryCapacityMwh: 1,
  powerCapacityMw: 1,
  efficiency: 0.9,
});

console.log('Result:', JSON.stringify(result1, null, 2));
console.log('\n---\n');

// Test 2: Specific date
console.log('Test 2: Calculate arbitrage for specific date (2025-12-23)');
const result2 = await calculateArbitrage({
  date: '2025-12-23',
  region: 'kyushu',
});

console.log('Result:', JSON.stringify(result2, null, 2));
console.log('\n---\n');

// Test 3: Custom charge/discharge windows
console.log('Test 3: Calculate arbitrage with custom charge/discharge windows');
const result3 = await calculateArbitrage({
  date: '2025-12-23',
  region: 'tokyo',
  chargePeriodStart: 1,
  chargePeriodEnd: 16,  // Charge during off-peak
  dischargePeriodStart: 35,  // Discharge during evening peak
  dischargePeriodEnd: 48,
});

console.log('Result:', JSON.stringify(result3, null, 2));

process.exit(0);
