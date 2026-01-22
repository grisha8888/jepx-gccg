const db = require('better-sqlite3')('features.db');
const features = db.prepare('SELECT * FROM features WHERE id = 94').all();
console.log(JSON.stringify(features[0], null, 2));
