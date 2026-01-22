const db = require('better-sqlite3')('features.db');
const features = db.prepare(`
  SELECT id, priority, category, name, description, steps, passes, in_progress, dependencies
  FROM features
  WHERE id = ?
`).get(91);

console.log(JSON.stringify(features, null, 2));
