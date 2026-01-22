const fs = require('fs');

// Read the WAL file which has more recent data
const buffer = fs.readFileSync('features.db-wal');
const text = buffer.toString('utf8', 0, Math.min(buffer.length, 5000000));

// Look for feature 75 specifically
const lines = text.split('\n');
console.log('=== Searching WAL for feature 75 ===\n');

let found75 = false;
let count = 0;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];

  // Search for 75 in various formats
  if (line.includes('75') && (line.includes('Trading') || line.includes('strategies') || line.includes('|75|') || line.match(/[^0-9]75[^0-9]/))) {
    // Only show lines with actual content
    if (line.length > 10) {
      console.log(`Line ${i}: ${line.substring(0, 300)}`);

      // Show context
      console.log('Context:');
      for (let j = Math.max(0, i - 2); j <= Math.min(lines.length - 1, i + 3); j++) {
        if (j !== i) {
          console.log(`  [${j}]: ${lines[j].substring(0, 200)}`);
        }
      }
      console.log('---\n');
      found75 = true;
      count++;

      if (count >= 10) {
        console.log('(Showing first 10 matches)\n');
        break;
      }
    }
  }
}

if (!found75) {
  console.log('Feature 75 not found in WAL file');
  console.log('WAL file size:', buffer.length, 'bytes');
}
