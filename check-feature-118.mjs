import Database from 'better-sqlite3';

const db = new Database('features.db', { readonly: true });

const result = db.prepare('SELECT id, category, name, description, steps FROM features WHERE id = 118').get();

console.log('Feature #118 Details:');
console.log('=====================');
console.log(JSON.stringify(result, null, 2));

db.close();
