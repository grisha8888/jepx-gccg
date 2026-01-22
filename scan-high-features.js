const fs = require('fs');

// Read the database
const dbBuffer = fs.readFileSync('features.db');
const walBuffer = fs.readFileSync('features.db-wal');
const combined = Buffer.concat([dbBuffer, walBuffer]);
const text = combined.toString('utf8', 0, Math.min(combined.length, 5000000));

console.log('=== Scanning for features 110-135 ===\n');

const lines = text.split('\n');
const foundIds = new Set();

// Look for patterns that might be feature names or categories
const featureKeywords = [
  'theme', 'settings', 'default', 'profile', 'region', 'date range',
  'export', 'import', 'csv', 'chart', 'graph', 'visualization',
  'responsive', 'mobile', 'loading', 'error', 'navigation',
  'sidebar', 'header', 'footer', 'dark', 'light', 'appearance'
];

for (let i = 0; i < Math.min(lines.length, 200000); i++) {
  const line = lines[i].toLowerCase();

  // Look for feature-related content
  for (const keyword of featureKeywords) {
    if (line.includes(keyword) && line.length > 10 && line.length < 500) {
      // Check if there's a number nearby that could be a feature ID
      const matches = line.match(/\b(1[1-3][0-9]|135)\b/g);
      if (matches) {
        matches.forEach(m => {
          foundIds.add(parseInt(m, 10));
        });
      }
    }
  }
}

const sortedIds = Array.from(foundIds).sort((a, b) => a - b);
console.log('Found potential feature IDs:', sortedIds);

// Now look for actual feature data by checking for JSON-like patterns
console.log('\n=== Looking for feature data patterns ===');

let inFeature = false;
let currentId = null;
let featureData = {};

for (let i = 0; i < Math.min(lines.length, 50000); i++) {
  const line = lines[i].trim();

  // Look for ID patterns
  const idMatch = line.match(/^(\d{2,3})\s*$/);
  if (idMatch) {
    if (currentId && Object.keys(featureData).length > 0) {
      console.log(`\nFeature ${currentId}:`, featureData);
    }
    currentId = parseInt(idMatch[1], 10);
    featureData = {};
    inFeature = true;
    continue;
  }

  // Look for category/name/description patterns
  if (inFeature && currentId) {
    if (line.includes('category:') || line.includes('name:') || line.includes('description:')) {
      const parts = line.split(':');
      if (parts.length >= 2) {
        const key = parts[0].trim().toLowerCase();
        const value = parts.slice(1).join(':').trim();
        featureData[key] = value;
      }
    }
  }
}

if (currentId && Object.keys(featureData).length > 0) {
  console.log(`\nFeature ${currentId}:`, featureData);
}

console.log('\n=== Summary ===');
console.log('Total unique IDs found:', sortedIds.length);
console.log('Highest ID:', sortedIds.length > 0 ? sortedIds[sortedIds.length - 1] : 'None');
