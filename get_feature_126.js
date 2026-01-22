import Database from 'better-sqlite3';

const db = new Database('features.db');
const feature = db.prepare('SELECT id, priority, category, name, description, passes, in_progress FROM features WHERE id = 126').get();
console.log(JSON.stringify(feature, null, 2));
db.close();
