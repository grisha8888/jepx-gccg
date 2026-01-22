const fs = require('fs');

// Read database as buffer
const buffer = fs.readFileSync('features.db-wal');

// Convert to string
const text = buffer.toString('utf8');

// Look for occurrences of "102"
const lines = text.split(/\n/);
const featureLines = [];

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  // Look for lines that contain feature data (pipe-delimited)
  if (line.includes('|') && (line.includes('102') || line.match(/\b102\b/))) {
    featureLines.push({index: i, line: line.substring(0, 500)});
  }
}

console.log(`Found ${featureLines.length} lines mentioning "102":\n`);

// Show first 20 matches
featureLines.slice(0, 20).forEach(({index, line}) => {
  console.log(`Line ${index}: ${line}`);
});
