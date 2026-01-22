const { drizzle } = require('drizzle-orm/postgres-js');
const postgres = require('postgres');

// Read .env.local manually
const fs = require('fs');
const envPath = '.env.local';
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach(line => {
    const [key, ...valueParts] = line.split('=');
    if (key && valueParts.length > 0) {
      process.env[key] = valueParts.join('=');
    }
  });
}

let connectionString = process.env.POSTGRES_URL || process.env.DATABASE_URL || '';
// Remove quotes if present
connectionString = connectionString.replace(/^["']|["']$/g, '');

async function addTestData() {
  const client = postgres(connectionString);
  const db = drizzle(client);

  // Generate test data for the last 30 days
  const testData = [];
  const today = new Date();

  for (let i = 29; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    // Generate 48 periods (30-min intervals) per day
    for (let period = 1; period <= 48; period++) {
      const datetime = new Date(date);
      datetime.setHours(0, (period - 1) * 30, 0, 0);

      // Generate realistic prices with daily patterns
      const basePrice = 10 + Math.random() * 20; // 10-30 JPY/kWh base

      // Peak hours (periods 18-28, roughly 9AM-2PM) have higher prices
      const isPeak = period >= 18 && period <= 28;
      const peakMultiplier = isPeak ? 1.5 : 1.0;

      const systemPrice = basePrice * peakMultiplier * (0.8 + Math.random() * 0.4);

      testData.push({
        datetime: datetime, // Use Date object directly
        date: dateStr,
        periodId: period,
        systemPrice: Math.round(systemPrice * 100) / 100,
        hokkaidoPrice: Math.round(systemPrice * 1.1 * 100) / 100,
        tohokuPrice: Math.round(systemPrice * 1.05 * 100) / 100,
        tokyoPrice: Math.round(systemPrice * 0.95 * 100) / 100,
        chuubuPrice: Math.round(systemPrice * 0.98 * 100) / 100,
        hokurikuPrice: Math.round(systemPrice * 1.02 * 100) / 100,
        kansaiPrice: Math.round(systemPrice * 0.92 * 100) / 100,
        chuugokuPrice: Math.round(systemPrice * 0.96 * 100) / 100,
        kyushuPrice: Math.round(systemPrice * 0.94 * 100) / 100,
        shikokuPrice: Math.round(systemPrice * 0.93 * 100) / 100,
        contractedVolume: Math.floor(1000000 + Math.random() * 500000),
      });
    }
  }

  console.log('Adding test spot price data...');
  console.log(`Generated ${testData.length} records (30 days × 48 periods)`);

  try {
    // Import schema dynamically
    const schemaModule = await import('./lib/db/schema.ts');
    const { spotPrices } = schemaModule;

    // Clear existing test data first
    console.log('Clearing existing test data...');
    await db.delete(spotPrices);

    // Insert test data in batches
    const batchSize = 100;
    for (let i = 0; i < testData.length; i += batchSize) {
      const batch = testData.slice(i, i + batchSize);
      await db.insert(spotPrices).values(batch);
      console.log(`Inserted ${i + batch.length} / ${testData.length} records`);
    }

    console.log('✅ Test spot price data added successfully!');

    // Verify data was inserted
    const drizzleModule = await import('drizzle-orm');
    const { count } = drizzleModule;
    const totalCount = await db.select({ count: count() }).from(spotPrices);
    console.log(`Total records in database: ${totalCount[0].count}`);

  } catch (error) {
    console.error('Error adding test data:', error);
    throw error;
  } finally {
    await client.end();
  }
}

addTestData().catch(console.error);
