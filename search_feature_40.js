const fs = require('fs');

// Read the features database
const data = fs.readFileSync('features.db', 'utf8');

// Search for feature #40 by looking for the ID
// The database is SQLite, but we can search for text patterns
const lines = data.split('\n');

// Look for lines containing "40" and nearby context
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  // Look for patterns that might be feature 40
  if (line.includes('asset') && (line.includes('detail') || line.includes('edit'))) {
    console.log(`Line ${i}: ${line.substring(0, 200)}`);
  }
}

// Also search for "40" specifically
console.log('\n=== Searching for "40" ===\n');
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (line.includes(' priority') || line.includes('Priority')) {
    console.log(`Line ${i}: ${line.substring(0, 300)}`);
  }
}
