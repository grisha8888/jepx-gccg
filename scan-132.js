const fs = require('fs');

// Read database as buffer
const buffer = fs.readFileSync('features.db');

// Convert to string (looking for readable text)
const text = buffer.toString('utf8', 0, Math.min(buffer.length, 50000));

// Split by lines and look for feature patterns
const lines = text.split('\n').filter(line => line.length > 50);

// Look for feature 132 specifically
const feature132 = lines.filter(line =>
  (line.includes('132') || line.includes('simulation detail')) &&
  (line.includes('Feature') || line.includes('category'))
);

console.log('Found lines related to feature 132:');
feature132.slice(0, 20).forEach((line, i) => {
  console.log(`\n[${i}]:`, line.substring(0, 300));
});

// Also scan for nearby features
console.log('\n\n=== Scanning for features 130-135 ===');
const nearbyFeatures = lines.filter(line =>
  line.includes('130|') || line.includes('131|') ||
  line.includes('132|') || line.includes('133|') ||
  line.includes('134|') || line.includes('135|')
);

nearbyFeatures.forEach(line => {
  try {
    const parts = line.split('|');
    if (parts.length > 3) {
      console.log(`\nFeature ${parts[0]}: ${parts[3] || 'No name'}`);
      if (parts[4]) console.log(`  Description: ${parts[4].substring(0, 100)}`);
    }
  } catch (e) {
    // Skip parsing errors
  }
});
