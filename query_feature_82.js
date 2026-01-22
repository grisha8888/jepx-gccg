const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('/Users/nvb/git/shadow-trading-poc/features.db', sqlite3.OPEN_READONLY);

db.get('SELECT id, priority, category, name, description, steps, passes, in_progress FROM features WHERE id = 82', (err, row) => {
    if (err) {
        console.error('Error:', err.message);
    } else if (row) {
        console.log('Feature Details for ID 82:');
        console.log('========================');
        console.log(`ID: ${row.id}`);
        console.log(`Priority: ${row.priority}`);
        console.log(`Category: ${row.category}`);
        console.log(`Name: ${row.name}`);
        console.log(`Description: ${row.description}`);
        console.log(`Steps: ${row.steps}`);
        console.log(`Passes: ${row.passes}`);
        console.log(`In Progress: ${row.in_progress}`);
    } else {
        console.log('Feature with ID 82 not found');
    }
    db.close();
});