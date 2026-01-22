const fs = require('fs');
const path = require('path');

async function testImport() {
  const csvPath = path.join(__dirname, 'test-data', 'test_minimal_77.csv');
  const formData = new FormData();
  formData.append('file', new Blob([fs.readFileSync(csvPath)], { type: 'text/csv' }), 'test_minimal_77.csv');

  try {
    const response = await fetch('http://localhost:3001/api/import/spot-prices', {
      method: 'POST',
      headers: {
        'x-dev-mode': 'true',
      },
      body: formData,
    });

    const text = await response.text();
    console.log('Status:', response.status);
    console.log('Response:', text);
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testImport();
