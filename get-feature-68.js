const Database = require('better-sqlite3');
const db = new Database('/Users/nvb/git/shadow-trading-poc/features.db', { readonly: true });
const feature = db.prepare('SELECT id, priority, category, name, description, steps, passes, in_progress FROM features WHERE id = 68').get();
console.log(JSON.stringify(feature, null, 2));
db.close();
