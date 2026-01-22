import postgres from 'postgres';

const connectionString = 'postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading';
const sql = postgres(connectionString);

async function testStrategyFetch() {
  try {
    // Simulate what the API does
    const strategyId = 15;

    // Check if strategy exists
    const strategyExists = await sql`
      SELECT * FROM strategies WHERE id = ${strategyId}
    `;

    console.log('Strategy exists:', strategyExists.length > 0);
    console.log('Strategy data:', JSON.stringify(strategyExists[0], null, 2));

    // Check userId match
    const currentUserId = 'dev-test-user-001';
    const strategyUserId = strategyExists[0].user_id;

    console.log('\nUser ID comparison:');
    console.log('Current user:', currentUserId);
    console.log('Strategy user:', strategyUserId);
    console.log('Match:', currentUserId === strategyUserId);

    await sql.end();
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

testStrategyFetch();
