const fs = require('fs');

// Read database as buffer
const buffer = fs.readFileSync('features.db');

// Convert to string and look for feature patterns
const text = buffer.toString('utf8', 0, Math.min(buffer.length, 500000));

// Count feature IDs
const featureIds = new Set();
const lines = text.split('\n');

for (const line of lines) {
  // Look for numbers that could be feature IDs (1-3 digit numbers)
  const matches = line.match(/\b\d{1,3}\b/g);
  if (matches) {
    for (const match of matches) {
      const num = parseInt(match, 10);
      if (num >= 1 && num <= 200) {
        featureIds.add(num);
      }
    }
  }
}

const sortedIds = Array.from(featureIds).sort((a, b) => a - b);
console.log(`Total unique feature IDs found: ${sortedIds.length}`);
console.log(`Range: ${sortedIds[0]} to ${sortedIds[sortedIds.length - 1]}`);
console.log('\nHighest feature IDs:', sortedIds.slice(-10));
