// Query feature 148 from features.db
import Database from 'better-sqlite3';

const db = new Database('features.db', { readonly: true });

const stmt = db.prepare(`
  SELECT id, priority, category, name, description, steps, passes, in_progress, dependencies
  FROM features
  WHERE id = 148
`);

const feature = stmt.get();

if (feature) {
  console.log(JSON.stringify(feature, null, 2));
} else {
  console.log('Feature 148 not found');
}

db.close();
