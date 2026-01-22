import { drizzle } from 'drizzle-orm/better-sqlite3';
import { eq } from 'drizzle-orm';
import * as schema from './lib/db/schema';
import Database from 'better-sqlite3';

const db = new Database('/Users/nvb/git/shadow-trading-poc/features.db');
const dbQuery = drizzle(db);

async function getFeature() {
    try {
        const feature = await dbQuery
            .select()
            .from(schema.features)
            .where(eq(schema.features.id, 82))
            .limit(1);

        if (feature.length > 0) {
            console.log('Feature Details for ID 82:');
            console.log('========================');
            console.log(`ID: ${feature[0].id}`);
            console.log(`Priority: ${feature[0].priority}`);
            console.log(`Category: ${feature[0].category}`);
            console.log(`Name: ${feature[0].name}`);
            console.log(`Description: ${feature[0].description}`);
            console.log(`Steps: ${feature[0].steps}`);
            console.log(`Passes: ${feature[0].passes}`);
            console.log(`In Progress: ${feature[0].in_progress}`);
        } else {
            console.log('Feature with ID 82 not found');
        }
    } catch (error) {
        console.error('Error querying database:', error);
    } finally {
        db.close();
    }
}

getFeature();