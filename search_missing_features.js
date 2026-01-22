const fs = require('fs');

const data = fs.readFileSync('features.db');
const text = data.toString('utf8', 100, Math.min(data.length, 300000));

const strings = text.split('\x00').filter(s => s.length > 20 && s.length < 800);

// Look for all accessibility features
const accessibilityFeatures = strings.filter(s => {
  const lower = s.toLowerCase();
  return (lower.includes('accessibility') ||
          lower.includes('keyboard') ||
          lower.includes('aria') ||
          lower.includes('screen reader') ||
          lower.includes('contrast')) &&
         !lower.includes('node_modules');
});

console.log('=== ALL Accessibility Features in Database ===\n');
accessibilityFeatures.forEach((s, i) => {
  // Extract feature info
  let featureNum = 'Unknown';
  let category = '';
  let name = '';

  const numMatch = s.match(/(?:^|\s)(\d{2,3})\|/);
  if (numMatch) featureNum = numMatch[1];

  const catMatch = s.match(/\|(accessibility|responsive|style|navigation|functional)\|/i);
  if (catMatch) category = catMatch[1];

  // Extract name (everything between pipes after category)
  const nameMatch = s.match(/\|[^|]+\|([^|]{10,100})\|/);
  if (nameMatch) name = nameMatch[1].trim();

  console.log(`\n#${featureNum} [${category}]: ${name}`);
});
