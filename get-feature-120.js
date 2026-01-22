const db = require('better-sqlite3')('features.db');
const fs = require('fs');

const stmt = db.prepare(`
  SELECT id, category, name, description, steps, dependencies, passes, in_progress
  FROM features
  WHERE id = 120
`);

const feature = stmt.get();

if (feature) {
  console.log(JSON.stringify(feature, null, 2));
} else {
  console.log('Feature #120 not found');
}

db.close();
