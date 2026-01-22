const fs = require('fs');

const buffer = fs.readFileSync('features.db-wal');
const text = buffer.toString('utf8');

// Look for the actual structure
const lines = text.split('\n');
const ids = [];
for (const line of lines) {
  const match = line.match(/"id":\s*(\d+)/);
  if (match) {
    const id = parseInt(match[1]);
    if (id >= 70 && id <= 80) {
      ids.push({id, line: line.substring(0, 200)});
    }
  }
}
console.log('Found IDs in range 70-80:');
ids.sort((a, b) => a.id - b.id).forEach(item => console.log(`ID ${item.id}: ${item.line}`));
