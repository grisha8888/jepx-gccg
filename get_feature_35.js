const fs = require('fs');
const data = JSON.parse(fs.readFileSync('./features.db', 'utf8'));
const feature35 = data.features.find(f => f.id === 35);
if (feature35) {
  console.log(JSON.stringify(feature35, null, 2));
} else {
  console.log('Feature #35 not found');
}
