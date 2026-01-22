import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const db = new Database(join(__dirname, 'features.db'));

const feature = db.prepare('SELECT * FROM features WHERE id = ?').get(85);

console.log('Feature #85 Details:');
console.log('===================');
console.log('ID:', feature.id);
console.log('Priority:', feature.priority);
console.log('Category:', feature.category);
console.log('Name:', feature.name);
console.log('Description:', feature.description);
console.log('Steps:', feature.steps);
console.log('Passes:', feature.passes);
console.log('In Progress:', feature.in_progress);
console.log('Dependencies:', feature.dependencies);

db.close();
