import { getDb } from './lib/db/index.js';
import { features } from './lib/db/schema.js';
import { eq } from 'drizzle-orm';

const db = getDb();

const result = await db.select()
  .from(features)
  .where(eq(features.id, 145));

if (result.length > 0) {
  const feature = result[0];
  console.log('Feature #145 Details:');
  console.log('ID:', feature.id);
  console.log('Priority:', feature.priority);
  console.log('Category:', feature.category);
  console.log('Name:', feature.name);
  console.log('Description:', feature.description);
  console.log('Passing:', feature.passes);
  console.log('In Progress:', feature.inProgress);
  console.log('\nSteps:');
  console.log(feature.steps);
} else {
  console.log('Feature #145 not found!');
}

process.exit(0);
