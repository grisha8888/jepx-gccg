// Test the calculate_arbitrage tool directly
const Database = require('better-sqlite3');
const path = require('path');

// Mock the database for testing
async function testCalculateArbitrage() {
  console.log('Testing calculate_arbitrage tool implementation...\n');

  // Test 1: Check if calculateArbitrage function exists
  console.log('✓ Test 1: Check if calculateArbitrage function is exported');
  try {
    const aiTools = require('./lib/ai-tools.ts');
    if (typeof aiTools.calculateArbitrage === 'function') {
      console.log('  ✓ calculateArbitrage function exists\n');
    } else {
      console.log('  ✗ calculateArbitrage function NOT found\n');
      return false;
    }
  } catch (error) {
    console.log('  ✗ Error loading ai-tools:', error.message, '\n');
    return false;
  }

  // Test 2: Check if formatArbitrageForAI function exists
  console.log('✓ Test 2: Check if formatArbitrageForAI function exists');
  try {
    const aiTools = require('./lib/ai-tools.ts');
    if (typeof aiTools.formatArbitrageForAI === 'function') {
      console.log('  ✓ formatArbitrageForAI function exists\n');
    } else {
      console.log('  ✗ formatArbitrageForAI function NOT found\n');
      return false;
    }
  } catch (error) {
    console.log('  ✗ Error:', error.message, '\n');
    return false;
  }

  // Test 3: Check if tool is registered in AI chat route
  console.log('✓ Test 3: Check if calculate_arbitrage tool is in chat route');
  const fs = require('fs');
  const chatRouteContent = fs.readFileSync('./app/api/ai/chat/route.ts', 'utf8');
  if (chatRouteContent.includes('calculate_arbitrage')) {
    console.log('  ✓ calculate_arbitrage tool found in chat route\n');
  } else {
    console.log('  ✗ calculate_arbitrage tool NOT found in chat route\n');
    return false;
  }

  // Test 4: Check if fallback response exists for arbitrage
  console.log('✓ Test 4: Check if fallback response for arbitrage exists');
  if (chatRouteContent.includes('arbitrage:')) {
    console.log('  ✓ Arbitrage fallback response found\n');
  } else {
    console.log('  ✗ Arbitrage fallback response NOT found\n');
    return false;
  }

  // Test 5: Check if getFallbackResponse handles arbitrage queries
  console.log('✓ Test 5: Check if getFallbackResponse handles arbitrage keywords');
  if (chatRouteContent.includes("lowerMessage.includes('arbitrage')")) {
    console.log('  ✓ Fallback response handles arbitrage keywords\n');
  } else {
    console.log('  ✗ Fallback response does NOT handle arbitrage keywords\n');
    return false;
  }

  console.log('All tests passed! ✓');
  return true;
}

testCalculateArbitrage().then(success => {
  process.exit(success ? 0 : 1);
});
