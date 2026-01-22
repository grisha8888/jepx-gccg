const db = require('better-sqlite3')('features.db');
const feature = db.prepare('SELECT id, priority, category, name, description, steps FROM features WHERE id = 32').get();
console.log(JSON.stringify(feature, null, 2));
db.close();
