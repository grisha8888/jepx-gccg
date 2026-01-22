const fs = require('fs');

// Read the features database
const data = fs.readFileSync('features.db', 'utf8');

// Search for "delete" in the data (this is a simple approach since it's SQLite)
const lines = data.split('\n');
for (const line of lines) {
  if (line.toLowerCase().includes('delete') && line.toLowerCase().includes('asset')) {
    console.log(line);
  }
}
