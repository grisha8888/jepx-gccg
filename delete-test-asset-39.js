const { createClient } = require('@libsql/client');
const client = createClient({ url: 'file:features.db' });

async function deleteTestAsset() {
  try {
    // Delete the test asset created during mobile testing
    const result = client.execute('DELETE FROM assets WHERE name = "Mobile Test Battery"');

    if (result.rowsAffected > 0) {
      console.log('✅ Test asset deleted successfully');
      console.log('   Rows affected:', result.rowsAffected);
    } else {
      console.log('⚠️  Test asset not found (may have been already deleted)');
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error deleting test asset:', error);
    process.exit(1);
  }
}

deleteTestAsset();
