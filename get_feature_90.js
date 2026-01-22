const sqlite3 = require('sqlite3');
const db = new sqlite3.Database('./features.db', sqlite3.OPEN_READONLY);

db.get("SELECT * FROM features WHERE id = 90", (err, row) => {
  if (err) {
    console.error(err);
  } else if (row) {
    console.log(JSON.stringify(row, null, 2));
  } else {
    console.log("Feature #90 not found");
  }
  db.close();
});
