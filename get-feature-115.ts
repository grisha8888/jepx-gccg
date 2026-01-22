import Database from 'better-sqlite3';

const db = new Database('features.db', { readonly: true });
const feature = db.prepare('SELECT * FROM features WHERE id = 115').get();
console.log(JSON.stringify(feature, null, 2));
db.close();
