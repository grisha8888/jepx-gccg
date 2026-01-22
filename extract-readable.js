const fs = require('fs');

const buffer = fs.readFileSync('features.db');
const readable = [];

let currentText = '';
for (let i = 0; i < buffer.length; i++) {
  const byte = buffer[i];
  if (byte >= 32 && byte <= 126) {
    currentText += String.fromCharCode(byte);
  } else {
    if (currentText.length > 15) {
      readable.push(currentText);
    }
    currentText = '';
  }
}

// Look for category names and feature names
const categories = new Set();
const features = [];

for (const text of readable) {
  // Check if it looks like a category
  if (text.length < 50 && !text.includes('[') && !text.includes('Step')) {
    if (['authentication', 'dashboard', 'functional', 'navigation', 'security', 'ui', 'feedback', 'ai'].includes(text.toLowerCase())) {
      categories.add(text);
    }
  }

  // Look for feature patterns (text followed by more text)
  if (text.length > 30 && text.length < 200) {
    if (!text.startsWith('Step') && !text.includes('Click') && !text.includes('Verify')) {
      features.push(text);
    }
  }
}

console.log('Categories found:');
Array.from(categories).forEach(c => console.log('  -', c));

console.log('\n\nFeature-like text (first 50):');
features.slice(0, 50).forEach((f, i) => {
  console.log(`  [${i}] ${f.substring(0, 100)}`);
});

// Search specifically for number 50, 52, 53
console.log('\n\n=== Searching for "52" ===');
for (const text of readable) {
  if (text.includes('52') && text.length > 10) {
    console.log(text);
  }
}

console.log('\n\n=== Searching for "53" ===');
for (const text of readable) {
  if (text.includes('53') && text.length > 10) {
    console.log(text);
  }
}
