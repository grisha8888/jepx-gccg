// Try using fs to read and parse SQLite database file
const fs = require('fs');

try {
  const data = fs.readFileSync('features.db');

  // SQLite databases have a specific header
  const header = data.toString('utf8', 0, 16);
  console.log('Database header:', header);

  // Look for readable strings that might contain feature info
  const text = data.toString('utf8', 100, Math.min(data.length, 100000));

  // Split by null bytes which SQLite uses as separators
  const strings = text.split('\x00').filter(s => s.length > 20 && s.length < 500);

  // Look for feature-related strings
  const features = strings.filter(s =>
    (s.includes('simulation') || s.includes('button') || s.includes('visible') || s.includes('accessibility')) &&
    !s.includes('node_modules')
  );

  console.log('\n=== Found feature-related strings ===');
  features.slice(0, 20).forEach((s, i) => {
    console.log(`\n[${i}]:`, s.substring(0, 150));
  });

} catch (e) {
  console.error('Error:', e.message);
}
