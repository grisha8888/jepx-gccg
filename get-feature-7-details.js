const db = require('better-sqlite3')();
const dbPath = './features.db';
const fs = require('fs');

if (!fs.existsSync(dbPath)) {
  console.error('Database not found');
  process.exit(1);
}

const database = db(dbPath);
const feature = database.prepare('SELECT * FROM features WHERE id = 7').get();

console.log('Feature #7 Details:');
console.log('==================');
console.log('ID:', feature.id);
console.log('Name:', feature.name);
console.log('Category:', feature.category);
console.log('Description:', feature.description);
console.log('\nVerification Steps:');
console.log(feature.steps);

database.close();
