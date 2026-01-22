const Database = require('better-sqlite3');
const db = new Database('features.db');

const feature = db.prepare(`
  SELECT id, priority, category, name, description, steps, passes, in_progress
  FROM features
  WHERE id = 43
`).get();

if (feature) {
  console.log(JSON.stringify(feature, null, 2));
} else {
  console.log('Feature #43 not found');
}

db.close();
