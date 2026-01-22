const fs = require('fs');

// Read database as buffer
const buffer = fs.readFileSync('features.db');

// Convert to string (looking for readable text)
const text = buffer.toString('utf8', 0, Math.min(buffer.length, 50000));

// Split by lines and look for feature patterns
const lines = text.split('\n').filter(line => line.length > 50);

// Look for feature 110 specifically
const feature110 = lines.filter(line =>
  (line.includes('110') || line.includes('simulation detail')) &&
  (line.includes('Feature') || line.includes('category'))
);

console.log('Found lines related to feature 110:');
feature110.slice(0, 20).forEach((line, i) => {
  console.log(`\n[${i}]:`, line.substring(0, 200));
});

// Also scan for nearby features
console.log('\n\n=== Scanning for features 108-112 ===');
const nearbyFeatures = lines.filter(line =>
  line.includes('108|') || line.includes('109|') ||
  line.includes('111|') || line.includes('112|')
);

nearbyFeatures.forEach(line => {
  try {
    const parts = line.split('|');
    if (parts.length > 3) {
      console.log(`\nFeature ${parts[0]}: ${parts[3] || 'No name'}`);
    }
  } catch (e) {
    // Skip parsing errors
  }
});
