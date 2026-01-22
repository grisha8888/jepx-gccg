const fs = require('fs');

// Read database as buffer
const buffer = fs.readFileSync('features.db');

// Convert to string
const text = buffer.toString('utf8', 0, Math.min(buffer.length, 100000));

// Look for in_progress markers and nearby context
const lines = text.split('\n');

// Find lines with "in_progress" and look for feature IDs
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (line.includes('in_progress') && line.length > 20) {
    // Look backward for feature ID
    for (let j = Math.max(0, i - 5); j <= i; j++) {
      const prevLine = lines[j];
      // Look for patterns like "functional" or "security" followed by feature description
      if (prevLine.includes('124') || (prevLine.includes('functional') || prevLine.includes('security') || prevLine.includes('navigation') || prevLine.includes('style'))) {
        console.log('Context around in_progress:');
        for (let k = Math.max(0, j); k <= Math.min(lines.length - 1, i + 2); k++) {
          console.log(`  [${k}]:`, lines[k].substring(0, 150));
        }
        console.log('---');
        break;
      }
    }
  }
}
