const fs = require('fs');
const path = require('path');

// Read the database file
const dbPath = './features.db';
if (!fs.existsSync(dbPath)) {
  console.error('Database not found');
  process.exit(1);
}

// Use better-sqlite3 if available, otherwise provide instructions
try {
  const Database = require('better-sqlite3');
  const db = new Database(dbPath, { readonly: true });

  // Get features 76-80
  const stmt = db.prepare('SELECT * FROM features WHERE id BETWEEN 76 AND 80');
  const features = stmt.all();

  console.log(JSON.stringify(features, null, 2));

  db.close();
} catch (err) {
  console.error('Error:', err.message);
  console.log('\nTrying alternative method...');

  // Fallback: Use sqlite3 if available
  try {
    const sqlite3 = require('sqlite3');
    const db = new sqlite3.Database('./features.db');

    db.all('SELECT * FROM features WHERE id BETWEEN 76 AND 80', (err, rows) => {
      if (err) {
        console.error('Error:', err);
        process.exit(1);
      }
      console.log(JSON.stringify(rows, null, 2));
      db.close();
    });
  } catch (err2) {
    console.error('Both methods failed:', err2.message);
    process.exit(1);
  }
}
