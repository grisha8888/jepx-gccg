const Database = require('better-sqlite3');
const db = new Database('features.db');
const row = db.prepare('SELECT id, name, description, steps, category, passes, in_progress FROM features WHERE id = 47').get();
console.log(JSON.stringify(row, null, 2));
db.close();
