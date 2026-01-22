const fs = require('fs');

// Create a minimal demand CSV file
const csvContent = `datetime,date,hour,hokkaido,tohoku,tokyo,chuubu,hokuriku,kansai,chuugoku,shikoku,kyushu
2024-01-01T00:00:00+09:00,2024-01-01,0,5500,12000,25000,18000,4000,22000,9000,4000,13000
2024-01-01T01:00:00+09:00,2024-01-01,1,5200,11500,24000,17500,3800,21000,8800,3900,12500
2024-01-01T02:00:00+09:00,2024-01-01,2,5000,11000,22000,17000,3600,20000,8500,3700,12000
`;

fs.writeFileSync('test-demand.csv', csvContent);
console.log('Created test-demand.csv');

// Now test the API endpoint
async function testDemandImport() {
  const FormData = require('form-data');
  const fs = require('fs');

  const form = new FormData();
  form.append('file', fs.createReadStream('test-demand.csv'));

  const response = await fetch('http://localhost:3000/api/import/demand', {
    method: 'POST',
    body: form,
    headers: {
      'x-dev-mode': 'true',
      ...form.getHeaders(),
    },
  });

  const result = await response.json();
  console.log('Response status:', response.status);
  console.log('Response body:', JSON.stringify(result, null, 2));
}

testDemandImport().catch(console.error);
