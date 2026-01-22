const fs = require('fs');

// Read the features database using raw file read
// This is a sqlite database, but we can try to read it as text to find feature 109
const dbContent = fs.readFileSync('features.db');

// Search for feature 109 in the binary data
const searchStr = 'Feature 109';
const searchStr2 = 'id:109';
const searchStr3 = '109';

// Since this is binary, let's just look for strings containing 109
const text = dbContent.toString('utf8', 0, dbContent.length);
const lines = text.split(/[^\x20-\x7E]+/).filter(s => s.length > 10);

// Print lines that might be feature descriptions
lines.forEach(line => {
  if (line.includes('focus') || line.includes('Focus') || line.includes('109')) {
    console.log(line);
  }
});
