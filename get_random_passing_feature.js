const Database = require('better-sqlite3');
const db = new Database('features.db');
const feature = db.prepare('SELECT id, name, status, verification_steps FROM features WHERE status = ? ORDER BY RANDOM() LIMIT 1').get('passing');
console.log(JSON.stringify(feature, null, 2));
db.close();
