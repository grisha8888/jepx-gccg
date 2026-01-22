const Database = require('better-sqlite3');
const db = new Database('features.db');
const feature45 = db.prepare('SELECT * FROM features WHERE id = 45').get();
console.log(JSON.stringify(feature45, null, 2));
db.close();
