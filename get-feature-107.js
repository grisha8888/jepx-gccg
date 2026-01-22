const fs = require('fs');

const db = fs.readFileSync('features.db', 'utf8');
const lines = db.split('\n').filter(l => l.trim());

for (const line of lines) {
  if (line.includes('107,') && line.includes('Feature #107')) {
    const parts = line.split(',');
    console.log('Raw line:', line.substring(0, 200));
    console.log('\nFeature #107 found!');
    console.log('Parsing manually...');
    break;
  }
}
