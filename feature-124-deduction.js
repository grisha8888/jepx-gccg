// Try to find feature 124 by reading the database file directly as binary
const fs = require('fs');

const dbBuffer = fs.readFileSync('features.db');
const walBuffer = fs.readFileSync('features.db-wal');

console.log('Database size:', dbBuffer.length, 'bytes');
console.log('WAL size:', walBuffer.length, 'bytes');

// Look for patterns that might indicate feature data
// SQLite stores data in text format, so let's search for common feature patterns

const combined = Buffer.concat([dbBuffer, walBuffer]);
const text = combined.toString('utf8', 0, Math.min(combined.length, 5000000));

// Feature data might contain JSON with "steps" array, or "category" fields
// Let's search for patterns around "124"

const lines = text.split('\n');
let feature124Data = null;
let currentFeature = null;
let lineCount = 0;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();

  // Look for lines that might be feature IDs or contain "124"
  if (line.includes('124') && line.length > 3) {
    // Check if this looks like it's part of a feature record
    const before = i > 0 ? lines[Math.max(0, i - 5)].join?.(' ') || lines[Math.max(0, i - 5)] : '';
    const after = i < lines.length - 1 ? lines[Math.min(lines.length - 1, i + 10)].join?.(' ') || lines[Math.min(lines.length - 1, i + 10)] : '';

    // Check for feature-related keywords nearby
    const context = (before + line + after).toLowerCase();
    if (context.includes('feature') || context.includes('category') ||
        context.includes('description') || context.includes('steps') ||
        context.includes('settings') || context.includes('default') ||
        context.includes('theme') || context.includes('profile')) {

      console.log('\n=== FOUND FEATURE 124 CONTEXT ===');
      console.log('Position:', i);
      console.log('Line:', line.substring(0, 200));

      // Show extended context
      console.log('\nExtended context (lines around it):');
      for (let j = Math.max(0, i - 10); j <= Math.min(lines.length - 1, i + 20); j++) {
        const l = lines[j];
        if (l && l.length > 0 && l.length < 500) {
          console.log(`  [${j}]: ${l.substring(0, 150)}`);
        }
      }

      feature124Data = { position: i, line };
      break;
    }
  }

  lineCount++;
  if (lineCount > 500000) break; // Don't scan forever
}

if (!feature124Data) {
  console.log('\nFeature 124 not found in binary scan');
  console.log('This could mean:');
  console.log('1. Feature ID 124 does not exist (max ID might be lower)');
  console.log('2. Feature data is compressed/binary format');
  console.log('3. Feature exists but has no searchable text');

  // Try to find what the highest feature ID is
  console.log('\n=== SEARCHING FOR ALL FEATURE IDs ===');
  const featureIds = new Set();
  const idPattern = /\b([1-9]|[1-9][0-9]|1[0-3][0-9]|135)\b/g;

  for (let i = 0; i < Math.min(lines.length, 100000); i++) {
    const matches = lines[i].match(idPattern);
    if (matches) {
      matches.forEach(m => {
        const num = parseInt(m, 10);
        if (num >= 100 && num <= 140) {
          featureIds.add(num);
        }
      });
    }
  }

  const sortedIds = Array.from(featureIds).sort((a, b) => a - b);
  console.log('Found feature IDs in range 100-140:', sortedIds.slice(-20));
}
