const Database = require('better-sqlite3');
const db = new Database('/Users/nvb/git/shadow-trading-poc/features.db', { readonly: true });

const result = db.prepare(`
  SELECT id, priority, category, name, description, steps, passes, in_progress, dependencies
  FROM features
  WHERE id = 52
`).get();

console.log('FEATURE #52:');
console.log('ID:', result.id);
console.log('Priority:', result.priority);
console.log('Category:', result.category);
console.log('Name:', result.name);
console.log('Passes:', result.passes);
console.log('In Progress:', result.in_progress);
console.log('\nDescription:', result.description);
console.log('\nSteps:', result.steps);
console.log('\nDependencies:', result.dependencies);

db.close();
