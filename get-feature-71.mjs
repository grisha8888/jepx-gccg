import Database from 'better-sqlite3';
const db = new Database('features.db');
const result = db.prepare('SELECT id, category, name, description, steps, passes, in_progress, dependencies FROM features WHERE id = ?').get(71);
console.log(JSON.stringify(result, null, 2));
db.close();
