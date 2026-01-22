const Database = require('better-sqlite3');
const db = new Database('features.db');
const stmt = db.prepare('SELECT id, priority, category, name, description, steps FROM features WHERE id = 155');
const row = stmt.get();
if (row) {
  console.log('Feature ID:', row.id);
  console.log('Priority:', row.priority);
  console.log('Category:', row.category);
  console.log('Name:', row.name);
  console.log('Description:', row.description);
  console.log('Steps:', row.steps);
} else {
  console.log('Feature not found');
}
db.close();
