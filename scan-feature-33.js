const fs = require('fs');

// Read database as buffer
const buffer = fs.readFileSync('features.db');

// Convert to string (looking for readable text)
const text = buffer.toString('utf8', 0, Math.min(buffer.length, 100000));

// Split by lines and look for feature patterns
const lines = text.split('\n').filter(line => line.length > 50);

// Look for feature 33 specifically
const feature33 = lines.filter(line =>
  line.includes('33|') ||
  (line.includes('33') && (line.includes('asset') || line.includes('edit')))
);

console.log('Found lines related to feature 33:');
feature33.slice(0, 30).forEach((line, i) => {
  console.log(`\n[${i}]:`, line.substring(0, 300));
});

// Also scan for nearby features
console.log('\n\n=== Scanning for features 30-36 ===');
const nearbyFeatures = lines.filter(line =>
  line.includes('30|') || line.includes('31|') ||
  line.includes('32|') || line.includes('33|') ||
  line.includes('34|') || line.includes('35|') ||
  line.includes('36|')
);

nearbyFeatures.forEach(line => {
  try {
    const parts = line.split('|');
    if (parts.length > 3) {
      console.log(`Feature ${parts[0]}: ${parts[3] || 'No name'}`);
    }
  } catch (e) {
    // Skip parsing errors
  }
});
