const fs = require('fs');

// Read database as buffer
const buffer = fs.readFileSync('features.db');

// Convert to string
const text = buffer.toString('utf8', 0, Math.min(buffer.length, 200000));

// Look for feature 124 specifically
const lines = text.split('\n');

console.log('=== Searching for feature 124 ===\n');

let found124 = false;
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];

  // Look for lines containing "124" that might be feature IDs
  if (line.includes('124') && line.length > 5) {
    // Show context around this line
    console.log(`Found at line ${i}:`);
    for (let j = Math.max(0, i - 2); j <= Math.min(lines.length - 1, i + 5); j++) {
      const preview = lines[j].substring(0, 200);
      console.log(`  [${j}]: ${preview}`);
    }
    console.log('---\n');
    found124 = true;
  }
}

if (!found124) {
  console.log('Feature 124 not found in database text scan');
}
