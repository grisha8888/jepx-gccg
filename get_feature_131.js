const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, 'features.db'));
const featureId = 131;

const row = db.prepare(`
  SELECT id, priority, category, name, description, steps, passes, in_progress, dependencies
  FROM features
  WHERE id = ?
`).get(featureId);

if (row) {
  console.log('Feature #131 Details:');
  console.log('=====================');
  console.log(`ID: ${row.id}`);
  console.log(`Priority: ${row.priority}`);
  console.log(`Category: ${row.category}`);
  console.log(`Name: ${row.name}`);
  console.log(`Description: ${row.description}`);
  console.log(`Passes: ${row.passes ? 'YES' : 'NO'}`);
  console.log(`In Progress: ${row.in_progress ? 'YES' : 'NO'}`);
  console.log(`Dependencies: ${row.dependencies || 'none'}`);
  console.log('\nSteps:');
  console.log(JSON.parse(row.steps).map((s, i) => `${i + 1}. ${s}`).join('\n'));
} else {
  console.log(`Feature #${featureId} not found!`);
}

db.close();
