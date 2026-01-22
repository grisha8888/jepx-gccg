const fs = require('fs');

const data = fs.readFileSync('features.db');
const text = data.toString('utf8', 100, Math.min(data.length, 200000));

// Split by null bytes
const strings = text.split('\x00').filter(s => s.length > 10 && s.length < 1000);

// Look for accessibility/presentation related features around 110
const relevantStrings = strings.filter(s => {
  const str = s.toLowerCase();
  return str.includes('accessible') ||
         str.includes('keyboard') ||
         str.includes('aria') ||
         str.includes('screen reader') ||
         str.includes('contrast') ||
         str.includes('color') ||
         str.includes('label');
});

console.log('=== Accessibility/Related Features ===');
relevantStrings.slice(0, 30).forEach((s, i) => {
  // Try to extract feature number if present
  const match = s.match(/feature\s+#?(\d+)/i);
  if (match) {
    console.log(`\n[${i}] Feature #${match[1]}:`, s.substring(0, 200));
  } else {
    console.log(`\n[${i}]`, s.substring(0, 200));
  }
});

// Also look for ANYTHING with "110" in it
console.log('\n\n=== Looking for "110" ===');
const with110 = strings.filter(s => s.includes('110'));
with110.forEach(s => {
  console.log(s.substring(0, 300));
});
