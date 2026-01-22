const db = require('better-sqlite3')('features.db');
const fs = require('fs');

const stmt = db.prepare(`
  SELECT id, priority, category, name, description, steps, passes, in_progress, dependencies
  FROM features
  WHERE id = 104
`);

const feature = stmt.get();

if (feature) {
  console.log('=== FEATURE #104 ===');
  console.log(`ID: ${feature.id}`);
  console.log(`Priority: ${feature.priority}`);
  console.log(`Category: ${feature.category}`);
  console.log(`Name: ${feature.name}`);
  console.log(`Passes: ${feature.passes ? '✅' : '❌'}`);
  console.log(`In Progress: ${feature.in_progress ? '🔄' : '❌'}`);
  console.log(`\nDescription:\n${feature.description}`);
  console.log(`\nDependencies: ${feature.dependencies || 'none'}`);
  console.log(`\nSteps:\n${feature.steps}`);
} else {
  console.log('Feature #104 not found');
}

db.close();
