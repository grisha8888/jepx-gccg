const fs = require('fs');

const buffer = fs.readFileSync('features.db');
const text = buffer.toString('utf8', 0, 2000000);
const lines = text.split('\n');

const findFeature = (num) => {
  const results = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('functional') && lines[i].includes(num.toString())) {
      results.push({idx: i, text: lines[i].substring(0, 200)});
    }
  }
  return results;
};

[73, 74, 77].forEach(n => {
  console.log('\n=== Feature ' + n + ' ===');
  const found = findFeature(n);
  if (found.length > 0) {
    found.slice(0, 3).forEach(f => console.log(f.text));
  } else {
    console.log('Not found');
  }
});
