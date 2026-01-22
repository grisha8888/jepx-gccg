const Database = require('better-sqlite3');
const fs = require('fs');

const dbPath = '/Users/nvb/git/shadow-trading-poc/features.db';

try {
    const db = new Database(dbPath, { readonly: true });
    const row = db.prepare('SELECT * FROM features WHERE id = 26').get();

    if (row) {
        console.log(JSON.stringify(row, null, 2));
    } else {
        console.log('No feature found with id=26');
    }

    db.close();
} catch (err) {
    console.error('Error:', err.message);
}
