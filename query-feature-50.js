const Database = require('better-sqlite3');

try {
  const db = new Database('features.db', { readonly: true });

  const stmt = db.prepare('SELECT * FROM features WHERE id = 50');
  const feature = stmt.get();

  if (feature) {
    console.log(JSON.stringify(feature, null, 2));
  } else {
    console.log('Feature #50 not found');
  }

  db.close();
} catch (error) {
  console.error('Error:', error.message);

  // Fallback: try to scan the file
  console.log('\nTrying fallback scan...');
  const fs = require('fs');
  const buffer = fs.readFileSync('features.db');

  // Look for readable strings
  let text = '';
  for (let i = 0; i < Math.min(buffer.length, 100000); i++) {
    const byte = buffer[i];
    if (byte >= 32 && byte <= 126) {
      text += String.fromCharCode(byte);
    } else if (byte === 10 || byte === 13) {
      text += '\n';
    }
  }

  // Search for 50 context
  const lines = text.split('\n');
  for (const line of lines) {
    if (line.includes('50') && line.length > 30) {
      console.log(line.substring(0, 200));
    }
  }
}
