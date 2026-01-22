const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../features.db'), { readonly: true });

const feature = db.prepare('SELECT id, category, name, description, steps FROM features WHERE id = 141').get();

console.log(JSON.stringify(feature, null, 2));

db.close();
