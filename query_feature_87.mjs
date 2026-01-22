import Database from 'better-sqlite3';

const db = new Database('./features.db');
const row = db.prepare('SELECT * FROM features WHERE id = 87').get();

if (row) {
    console.log(`Feature #${row.id}`);
    console.log(`Name: ${row.name}`);
    console.log(`Category: ${row.category}`);
    console.log(`Description: ${row.description}`);
    console.log(`Steps: ${row.steps}`);
    console.log(`Passes: ${row.passes}`);
    console.log(`In Progress: ${row.in_progress}`);
    console.log(`Dependencies: ${row.dependencies}`);
} else {
    console.log("Feature not found");
}

db.close();
