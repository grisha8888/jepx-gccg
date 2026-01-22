const Database = require('better-sqlite3');
const db = new Database('features.db', { readonly: true });
const result = db.prepare('SELECT id, category, name, description, steps, passes, in_progress, dependencies FROM features WHERE id = 33').get();
console.log(JSON.stringify(result, null, 2));
db.close();
