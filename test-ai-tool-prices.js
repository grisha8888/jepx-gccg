const { getSpotPrices } = require('./lib/ai-tools.ts');

async function test() {
  console.log('Testing getSpotPrices tool...');

  const result = await getSpotPrices({
    region: 'kyushu',
    startDate: '2024-01-01',
    endDate: '2024-01-31',
    limit: 10,
  });

  console.log('Result:', JSON.stringify(result, null, 2));
}

test().catch(console.error);
