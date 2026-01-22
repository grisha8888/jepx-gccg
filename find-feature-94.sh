#!/bin/bash

# Try to use better-sqlite3 via a Node script that's already been built
cat > /tmp/query-feature-94.mjs << 'EOF'
import Database from 'better-sqlite3';
const db = new Database('features.db', { readonly: true });
const result = db.prepare('SELECT * FROM features WHERE id = 94').get();
console.log(JSON.stringify(result, null, 2));
db.close();
EOF

node /tmp/query-feature-94.mjs
