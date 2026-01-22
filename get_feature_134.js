const Database = require('better-sqlite3');
const db = new Database('/Users/nvb/git/shadow-trading-poc/features.db');
const feature = db.prepare('SELECT * FROM features WHERE id = ?').get(134);
console.log(JSON.stringify(feature, null, 2));
db.close();
