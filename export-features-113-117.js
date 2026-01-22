const { execSync } = require('child_process');
const fs = require('fs');

try {
  const output = execSync('python3 export-features-113-117.py', { encoding: 'utf-8' });
  console.log(output);
} catch (error) {
  console.error('Error:', error.message);
}
