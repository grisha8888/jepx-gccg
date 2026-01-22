const fs = require('fs');

// Try the main DB file
const buffer = fs.readFileSync('features.db');
const text = buffer.toString('utf8');

const lines = text.split('\n');
const ids = new Set();

for (const line of lines) {
  // Look for JSON id patterns
  const matches = line.matchAll(/"id":\s*(\d+)/g);
  for (const match of matches) {
    ids.add(parseInt(match[1]));
  }
}

const sorted = Array.from(ids).sort((a, b) => a - b);
console.log('Total unique feature IDs found:', sorted.length);
console.log('Lowest ID:', sorted[0]);
console.log('Highest ID:', sorted[sorted.length - 1]);
console.log('\nIDs 70-80:');
sorted.filter(id => id >= 70 && id <= 80).forEach(id => console.log('  -', id));
