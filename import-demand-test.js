const fs = require('fs');
const FormData = require('form-data');

async function importDemandData() {
  console.log('Importing demand data...');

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
  console.log('Response:', JSON.stringify(result, null, 2));
}

importDemandData().catch(console.error);
