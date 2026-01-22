const fs = require('fs');

// Read database as buffer
const buffer = fs.readFileSync('features.db');

// Convert to string (looking for readable text)
const text = buffer.toString('utf8', 0, Math.min(buffer.length, 50000));

// Split by lines and look for feature patterns
const lines = text.split('\n').filter(line => line.length > 30);

// Look for feature 53 specifically
console.log('=== Scanning for feature 53 ===');
const feature53 = lines.filter(line =>
  (line.includes('53|') || line.includes('53 ')) &&
  (line.includes('Feature') || line.includes('category') || line.includes('pass') || line.includes('name'))
);

feature53.slice(0, 30).forEach((line, i) => {
  console.log(`\n[${i}]:`, line.substring(0, 400));
});

// Also scan for nearby features (48-58)
console.log('\n\n=== Scanning for features 48-58 ===');
const nearbyFeatures = lines.filter(line =>
  line.match(/(48|49|50|51|52|53|54|55|56|57|58)\|/)
);

nearbyFeatures.forEach(line => {
  try {
    const parts = line.split('|');
    if (parts.length > 3) {
      const status = parts[2] === '1' ? 'PASSING' : 'PENDING';
      console.log(`\nFeature ${parts[0]}: ${parts[3] || 'No name'} [${status}]`);
    }
  } catch (e) {
    // Skip parsing errors
  }
});
