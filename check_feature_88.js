// Check feature 88 status
const fs = require('fs');

// Read the features db using the standard SQLite module that ships with Node 24+
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('/Users/nvb/git/shadow-trading-poc/features.db');

const stmt = db.prepare('SELECT * FROM features WHERE id = 88');
const feature = stmt.get();

if (feature) {
  console.log('Feature #88:', JSON.stringify(feature, null, 2));
} else {
  console.log('Feature #88 not found');
}

// Also check in-progress features
const inProgressStmt = db.prepare('SELECT id, name, in_progress, passes FROM features WHERE in_progress = 1');
const inProgressFeatures = inProgressStmt.all();
console.log('\nIn-progress features:', JSON.stringify(inProgressFeatures, null, 2));

db.close();
