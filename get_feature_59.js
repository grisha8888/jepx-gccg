const Database = require('better-sqlite3');
const db = new Database('./features.db', { readonly: true });

const row = db.prepare('SELECT * FROM features WHERE id = 59').get();
if (row) {
  console.log(JSON.stringify(row, null, 2));
} else {
  console.log('Feature #59 not found');
}

db.close();
