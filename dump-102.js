const fs = require('fs');

// Read the WAL file which has more recent data
const buffer = fs.readFileSync('features.db-wal');
const text = buffer.toString('utf8', 0, Math.min(buffer.length, 2000000));

// Look for feature 102 specifically
const lines = text.split('\n');
console.log('=== Searching WAL for feature 102 ===\n');

let found102 = false;
let count = 0;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];

  // More comprehensive search for 102
  if (line.includes('102')) {
    // Only show lines with actual content
    if (line.length > 5) {
      console.log(`Line ${i}: ${line.substring(0, 300)}`);

      // Show context
      console.log('Context:');
      for (let j = Math.max(0, i - 2); j <= Math.min(lines.length - 1, i + 3); j++) {
        if (j !== i) {
          console.log(`  [${j}]: ${lines[j].substring(0, 150)}`);
        }
      }
      console.log('---\n');
      found102 = true;
      count++;

      if (count >= 5) {
        console.log('(Too many matches, stopping)\n');
        break;
      }
    }
  }
}

if (!found102) {
  console.log('Feature 102 not found in WAL file');
  console.log('WAL file size:', buffer.length, 'bytes');

  // Show some sample lines to understand format
  console.log('\nSample lines from WAL:');
  for (let i = 0; i < Math.min(20, lines.length); i++) {
    if (lines[i].length > 10) {
      console.log(`  [${i}]: ${lines[i].substring(0, 100)}`);
    }
  }
}
