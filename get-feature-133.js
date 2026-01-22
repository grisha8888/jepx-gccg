const Database = require('better-sqlite3');
const db = new Database('features.db');

const featureId = 133;
const row = db.prepare('SELECT * FROM features WHERE id = ?').get(featureId);

if (row) {
  console.log('=== FEATURE #133 DETAILS ===\n');
  console.log('ID:', row.id);
  console.log('Priority:', row.priority);
  console.log('Category:', row.category);
  console.log('Name:', row.name);
  console.log('Description:', row.description);
  console.log('Steps:', row.steps);
  console.log('Passes:', row.passes ? 'YES' : 'NO');
  console.log('In Progress:', row.in_progress ? 'YES' : 'NO');
} else {
  console.log('Feature #133 not found');
}

db.close();
