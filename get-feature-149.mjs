import Database from 'better-sqlite3';

const db = new Database('features.db');
const stmt = db.prepare('SELECT id, name, description, steps FROM features WHERE id = 149');
const row = stmt.get();

if (row) {
  console.log(`ID: ${row.id}`);
  console.log(`Name: ${row.name}`);
  console.log(`Description: ${row.description}`);
  console.log(`Steps: ${row.steps}`);
} else {
  console.log('Feature #149 not found');
}

db.close();
