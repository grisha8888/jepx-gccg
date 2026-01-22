const fs = require('fs');

const buffer = fs.readFileSync('features.db');
const text = buffer.toString('utf8', 0, Math.min(buffer.length, 5000000));

const lines = text.split('\n').filter(line => line.length > 50);

// Look for trading strategy related features
console.log('=== Searching for Trading Strategy features ===\n');

const strategyFeatures = lines.filter(line =>
  line.toLowerCase().includes('strategy') ||
  line.toLowerCase().includes('trading')
);

console.log(`Found ${strategyFeatures.length} strategy-related lines\n`);

// Parse and show first 20
strategyFeatures.slice(0, 20).forEach((line, i) => {
  // Try to extract feature ID
  const idMatch = line.match(/^(\d+)\|/);
  if (idMatch) {
    const id = idMatch[1];
    const nameMatch = line.match(/\|([^|]+?)\|/);
    const name = nameMatch ? nameMatch[1] : 'Unknown';
    console.log(`[${id}] ${name.substring(0, 80)}`);
  } else {
    console.log(`[${i}]: ${line.substring(0, 120)}`);
  }
});
