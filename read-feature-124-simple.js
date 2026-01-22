const fs = require('fs');

// Read the database file
const data = fs.readFileSync('features.db', 'binary');

// Look for text patterns that might contain feature 124 info
const text = data.toString('utf8', 0, Math.min(data.length, 500000));

// Find patterns around "124"
const lines = text.split('\n');
let inFeature124 = false;
let foundInfo = false;

console.log('=== Searching for Feature #124 ===\n');

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];

  // Look for feature ID 124
  if (line.includes('124') && line.length > 10) {
    // Check if this looks like feature data
    if (line.includes('trading') || line.includes('simulation') ||
        line.includes('strategy') || line.includes('asset') ||
        line.includes('auth') || line.includes('dashboard') ||
        line.includes('price') || line.includes('weather') ||
        line.includes('demand') || line.includes('AI')) {

      console.log(`Found at offset ${i}:`);
      // Show context
      for (let j = Math.max(0, i - 3); j <= Math.min(lines.length - 1, i + 10); j++) {
        const preview = lines[j].substring(0, 150);
        console.log(`  ${j}: ${preview}`);
      }
      console.log('---\n');
      foundInfo = true;
    }
  }
}

if (!foundInfo) {
  console.log('Could not find feature 124 info in database');
}
