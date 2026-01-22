const fs = require('fs');

// Try to read the raw database file and look for feature #50
// This is a workaround since better-sqlite3 isn't compiled

const dbPath = 'features.db';
const buffer = fs.readFileSync(dbPath);

// Look for strings near "feature" "50" etc.
// This is very basic but might give us some info
const content = buffer.toString('utf8', 0, Math.min(10000, buffer.length));

console.log('Database file size:', buffer.length);
console.log('First 1000 bytes (string representation):');
console.log(content.substring(0, 1000));

// Let's search for patterns related to feature 50
const searchTerms = ['category', 'name', 'description', 'steps'];
console.log('\nSearching for feature metadata...');
