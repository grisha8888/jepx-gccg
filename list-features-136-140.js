// Simple script to list features 136-140 using better-sqlite3 API directly
const sqlite3 = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'features.db');
console.log('Database path:', dbPath);

try {
  const db = new sqlite3(dbPath, { readonly: true });

  const stmt = db.prepare('SELECT id, name, description, category, passes, in_progress FROM features WHERE id BETWEEN 136 AND 140');
  const features = stmt.all();

  console.log(JSON.stringify(features, null, 2));

  db.close();
} catch (error) {
  console.error('Error:', error.message);
  // Try alternate approach using node's child process to call sqlite3
  const { execSync } = require('child_process');
  try {
    const result = execSync(`sqlite3 features.db "SELECT json_object('id', id, 'name', name, 'description', description) FROM features WHERE id = 138;"`, { encoding: 'utf8' });
    console.log('Result from sqlite3 CLI:', result);
  } catch (e) {
    console.error('sqlite3 CLI also failed:', e.message);
  }
}
