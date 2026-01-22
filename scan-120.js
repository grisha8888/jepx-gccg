// Use SQLite directly
const fs = require('fs');

// Read the WAL file content
const walContent = fs.readFileSync('features.db-wal', 'utf8');

// Search for feature 120
const lines = walContent.split('\n');
for (const line of lines) {
  if (line.includes('Feature #120') || (line.includes('120') && line.includes('Query'))) {
    console.log(line);
  }
}
