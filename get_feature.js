const Database = require('better-sqlite3');
const db = new Database('./features.db');
const featureId = process.argv[2] || 1;
const row = db.prepare('SELECT id, name, description, steps, category, dependencies, passes, in_progress FROM features WHERE id = ?').get(featureId);
console.log(JSON.stringify(row, null, 2));
db.close();
