const fs = require('fs');

// Read database as buffer
const buffer = fs.readFileSync('features.db');

// Convert to string (looking for readable text)
const text = buffer.toString('utf8', 0, Math.min(buffer.length, 50000));

// Split by lines and look for feature patterns
const lines = text.split('\n').filter(line => line.length > 30);

// Look for feature 50 specifically
console.log('=== Scanning for feature 50 ===');
const feature50 = lines.filter(line =>
  (line.includes('50|') || line.includes('50 ')) &&
  (line.includes('Feature') || line.includes('category') || line.includes('pass'))
);

feature50.slice(0, 30).forEach((line, i) => {
  console.log(`\n[${i}]:`, line.substring(0, 300));
});

// Also scan for nearby features (45-55)
console.log('\n\n=== Scanning for features 45-55 ===');
const nearbyFeatures = lines.filter(line =>
  line.match(/(45|46|47|48|49|50|51|52|53|54|55)\|/)
);

nearbyFeatures.forEach(line => {
  try {
    const parts = line.split('|');
    if (parts.length > 3) {
      console.log(`\nFeature ${parts[0]}: ${parts[3] || 'No name'} - ${parts[2] || ''}`);
    }
  } catch (e) {
    // Skip parsing errors
  }
});

// Look for any unique identifiers
console.log('\n\n=== Looking for feature metadata ===');
const metaLines = lines.filter(line =>
  line.includes('category') ||
  line.includes('authentication') ||
  line.includes('dashboard') ||
  line.includes('trading')
);

metaLines.slice(0, 10).forEach((line, i) => {
  console.log(`\n[${i}]:`, line.substring(0, 250));
});
