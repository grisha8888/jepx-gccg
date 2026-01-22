// Simple script to find feature 50 using text scanning
const fs = require('fs');

// Read database
const data = fs.readFileSync('features.db', 'utf8');

// Look for feature 50 pattern
// SQLite stores text data, so we can search for it
const lines = data.split(/\r?\n/);

// Search for lines containing feature info
console.log('Searching for Feature #50...\n');

// Look for category patterns near feature 50
const categories = [
  'authentication',
  'dashboard',
  'functional',
  'navigation',
  'security',
  'ui'
];

// Find any line with "50" and nearby context
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];

  // Look for the number 50 in various contexts
  if (line.includes('50') && line.length > 20) {
    // Check if it looks like feature data
    if (line.includes('category') || line.includes('Feature') ||
        line.includes('steps') || line.includes('pass')) {
      console.log(`Found potential match at line ${i}:`);
      console.log(line.substring(0, 200));
      console.log();
    }
  }
}

// Also search for common feature names around #50
const featureNames = [
  'Create simulation',
  'Run simulation',
  'Simulation results',
  'Asset edit',
  'Strategy edit',
  'Delete',
  'Export',
  'Import'
];

console.log('Searching for simulation-related features...\n');
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  for (const name of featureNames) {
    if (line.toLowerCase().includes(name.toLowerCase()) && line.length > 30) {
      console.log(`Line ${i}: ${line.substring(0, 150)}`);
      break;
    }
  }
}
