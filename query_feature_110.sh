#!/bin/bash
# Use Node.js to query the feature database
node --input-type=module -e "
import fs from 'fs';

// Read the binary database file and look for the string "Feature #110"
const data = fs.readFileSync('features.db', 'utf8');
const lines = data.split('\n');

// Look for feature 110
const found = lines.filter(line => line.includes('110') && line.includes('|'));

if (found.length > 0) {
  console.log('Found lines with 110:');
  found.slice(0, 10).forEach(line => console.log(line));
} else {
  console.log('Feature #110 not found in text search');
  console.log('Trying alternative approach...');

  // Look for nearby features to understand context
  const nearby = lines.filter(line =>
    (line.includes('109|') || line.includes('111|') || line.includes('112|'))
  );

  console.log('\\nNearby features:');
  nearby.slice(0, 5).forEach(line => console.log(line));
}
" 2>&1 | head -30
