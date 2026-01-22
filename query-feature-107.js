const Database = require('better-sqlite3');
const db = new Database('features.db');

const result = db.prepare("SELECT id, category, name, description, steps, passes, in_progress FROM features WHERE id = 107").get();

if (result) {
    console.log(`Feature #${result.id}`);
    console.log(`Category: ${result.category}`);
    console.log(`Name: ${result.name}`);
    console.log(`Description: ${result.description}`);
    console.log(`Steps:`, result.steps);
    console.log(`Passes: ${result.passes === 1 ? 'YES' : 'NO'}`);
    console.log(`In Progress: ${result.in_progress === 1 ? 'YES' : 'NO'}`);
} else {
    console.log('Feature #107 not found');
}

db.close();
