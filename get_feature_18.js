const Database = require('better-sqlite3');
const db = new Database('/Users/nvb/git/shadow-trading-poc/features.db');
const row = db.prepare('SELECT id, name, description, steps FROM features WHERE id = 18').get();
console.log(JSON.stringify(row, null, 2));
db.close();
