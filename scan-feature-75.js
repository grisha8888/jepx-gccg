const fs = require('fs');

// Read database as buffer
const buffer = fs.readFileSync('features.db');

// Convert to string (looking for readable text)
const text = buffer.toString('utf8', 0, Math.min(buffer.length, 500000));

// Split by lines and look for feature patterns
const lines = text.split('\n').filter(line => line.length > 30);

// Look for feature 75 specifically
console.log('=== Scanning for feature 75 ===');
const feature75 = lines.filter(line =>
  (line.includes('75|') || line.includes(' 75 ')) &&
  (line.includes('Feature') || line.includes('category') || line.includes('pass') || line.includes('name'))
);

if (feature75.length > 0) {
  feature75.slice(0, 5).forEach((line, i) => {
    console.log(`\n[${i}]:`, line.substring(0, 500));
  });
} else {
  console.log('Feature 75 not found directly');
}

// Also scan for nearby features (70-80)
console.log('\n\n=== Scanning for features 70-80 ===');
const nearbyFeatures = lines.filter(line =>
  line.match(/(70|71|72|73|74|75|76|77|78|79|80)\|/)
);

if (nearbyFeatures.length > 0) {
  nearbyFeatures.forEach(line => {
    try {
      const parts = line.split('|');
      if (parts.length > 3) {
        const id = parts[0].trim();
        const passes = parts[2];
        const status = passes === '1' ? 'PASSING' : 'PENDING';
        const name = parts[4] || parts[3] || 'No name';
        console.log(`\nFeature ${id}: ${name.substring(0, 60)} [${status}]`);
      }
    } catch (e) {
      // Skip parsing errors
    }
  });
} else {
  console.log('No features found in range 70-80');

  // Let's see what range we DO have
  console.log('\n=== Checking what feature ranges exist ===');
  const allFeatureLines = lines.filter(line => line.match(/^\d+\|/));
  const ids = allFeatureLines.map(line => {
    const match = line.match(/^(\d+)\|/);
    return match ? parseInt(match[1]) : null;
  }).filter(id => id !== null);

  const uniqueIds = [...new Set(ids)].sort((a, b) => a - b);
  console.log('Lowest feature ID:', uniqueIds[0]);
  console.log('Highest feature ID:', uniqueIds[uniqueIds.length - 1]);
  console.log('Total features found:', uniqueIds.length);
}
