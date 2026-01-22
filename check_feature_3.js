const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('/Users/nvb/git/shadow-trading-poc/features.db');
const stmt = db.prepare('SELECT id, name, passes FROM features WHERE id = 3');
const feature = stmt.get();
console.log('Feature #3:', JSON.stringify(feature, null, 2));
db.close();
