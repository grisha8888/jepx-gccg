import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const db = new Database(join(__dirname, 'features.db'), { readonly: true });

// Query feature #62
const feature62 = db.prepare('SELECT * FROM features WHERE id = 62').get();
console.log('Feature #62:');
console.log(JSON.stringify(feature62, null, 2));

// Query features around #62
console.log('\n\nFeatures around #62:');
const nearbyFeatures = db.prepare('SELECT id, priority, name, category, passes, in_progress FROM features WHERE priority >= 58 AND priority <= 67 ORDER BY priority').all();
console.log(JSON.stringify(nearbyFeatures, null, 2));

db.close();
