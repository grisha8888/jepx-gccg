const fs = require('fs');

const wal = fs.readFileSync('features.db-wal');
const text = wal.toString('utf8', 0, Math.min(wal.length, 1000000));

// Look for numbers in the 90s range
const matches = text.match(/\b9[0-9]\b/g);
const unique = [...new Set(matches)].sort((a, b) => parseInt(a) - parseInt(b));

console.log('Feature IDs in 90s range found in WAL:', unique);

// Also search for any text containing "feature" and a number
const lines = text.split('\n');
const featureLines = [];
for (const line of lines) {
  if (line.toLowerCase().includes('feature') && /\b9[0-9]\b/.test(line)) {
    featureLines.push(line.trim());
  }
}

console.log('\nLines containing "feature" and 90s numbers:');
featureLines.slice(0, 20).forEach(l => console.log('  ', l));
