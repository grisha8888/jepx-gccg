const { drizzle } = require('drizzle-orm/postgres-js');
const postgres = require('postgres');

require('dotenv').config({ path: '.env.local' });

const connectionString = process.env.POSTGRES_URL || process.env.DATABASE_URL;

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

    // Generate realistic temperatures for each city
    testData.push({
      date: dateStr,
      sapporoTmax: (5 + Math.random() * 10).toFixed(2), // 5-15°C
      sapporoTmin: (-2 + Math.random() * 5).toFixed(2), // -2 to 3°C
      sendaiTmax: (10 + Math.random() * 10).toFixed(2), // 10-20°C
      sendaiTmin: (2 + Math.random() * 6).toFixed(2), // 2-8°C
      tokyoTmax: (15 + Math.random() * 10).toFixed(2), // 15-25°C
      tokyoTmin: (8 + Math.random() * 6).toFixed(2), // 8-14°C
      nagoyaTmax: (14 + Math.random() * 10).toFixed(2), // 14-24°C
      nagoyaTmin: (7 + Math.random() * 6).toFixed(2), // 7-13°C
      kanazawaTmax: (13 + Math.random() * 10).toFixed(2), // 13-23°C
      kanazawaTmin: (6 + Math.random() * 6).toFixed(2), // 6-12°C
      osakaTmax: (16 + Math.random() * 10).toFixed(2), // 16-26°C
      osakaTmin: (9 + Math.random() * 6).toFixed(2), // 9-15°C
      hiroshimaTmax: (17 + Math.random() * 10).toFixed(2), // 17-27°C
      hiroshimaTmin: (10 + Math.random() * 6).toFixed(2), // 10-16°C
      matsuyamaTmax: (18 + Math.random() * 10).toFixed(2), // 18-28°C
      matsuyamaTmin: (11 + Math.random() * 6).toFixed(2), // 11-17°C
      fukuokaTmax: (19 + Math.random() * 10).toFixed(2), // 19-29°C
      fukuokaTmin: (12 + Math.random() * 6).toFixed(2), // 12-18°C
    });
  }

  console.log('Adding test weather data...');
  console.log(`Generated ${testData.length} days of data`);

  try {
    // Import schema dynamically
    const { weather } = await import('./lib/db/schema.js');

    // Insert data
    await db.insert(weather).values(testData).onConflictDoNothing();
    console.log('Successfully added test weather data!');
  } catch (error) {
    console.error('Error adding test data:', error);
  } finally {
    await client.end();
  }
}

addTestData();
