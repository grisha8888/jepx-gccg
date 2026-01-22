const { neon } = require('@neondatabase/serverless');

async function checkPriceDates() {
  const sql = neon(process.env.JEPX_DATABASE_URL);

  const result = await sql`
    SELECT
      MIN(date) as min_date,
      MAX(date) as max_date,
      COUNT(*) as total_count
    FROM spot_prices
  `;

  console.log('Date range in spot_prices table:');
  console.log(JSON.stringify(result[0], null, 2));

  const sample = await sql`
    SELECT date, datetime
    FROM spot_prices
    ORDER BY date DESC
    LIMIT 5
  `;

  console.log('\nSample dates (most recent):');
  console.log(JSON.stringify(sample, null, 2));
}

checkPriceDates().catch(console.error);
