import Database from 'better-sqlite3';
const db = new Database('/Users/nvb/git/shadow-trading-poc/features.db', { readonly: true });
const feature = db.prepare('SELECT * FROM features WHERE id = ?').get(145);
console.log(JSON.stringify(feature, null, 2));
db.close();
