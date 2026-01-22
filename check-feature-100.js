const Database = require('better-sqlite3');
const db = new Database('features.db');
const feature100 = db.prepare('SELECT * FROM features WHERE id = 100').get();
console.log(JSON.stringify(feature100, null, 2));
db.close();
