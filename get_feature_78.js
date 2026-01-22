const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./features.db');

db.get('SELECT * FROM features WHERE id = 78', (err, row) => {
  if (err) {
    console.error('Error:', err);
    process.exit(1);
  }
  console.log(JSON.stringify(row, null, 2));
  db.close();
});
