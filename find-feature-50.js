const fs = require('fs');

const buffer = fs.readFileSync('features.db');
const readable = [];

let currentText = '';
for (let i = 0; i < buffer.length; i++) {
  const byte = buffer[i];
  if (byte >= 32 && byte <= 126) {
    currentText += String.fromCharCode(byte);
  } else {
    if (currentText.length > 10) {
      readable.push(currentText);
    }
    currentText = '';
  }
}

console.log('=== Looking for [50] marker ===\n');
let found50 = false;
let contextBefore = [];
let contextAfter = [];

for (let i = 0; i < readable.length; i++) {
  const text = readable[i];

  if (text.includes('[50]')) {
    found50 = true;
    console.log('FOUND [50]!');
    console.log('Context before:');
    contextBefore.slice(-5).forEach(t => console.log('  ', t));
    console.log('\nTarget:', text);
    console.log('\nContext after:');
    for (let j = 1; j <= 10 && i + j < readable.length; j++) {
      const next = readable[i + j];
      if (next.length > 20) {
        console.log('  ', next);
      }
    }
    break;
  }

  if (text.length > 20) {
    contextBefore.push(text);
    if (contextBefore.length > 20) contextBefore.shift();
  }
}

if (!found50) {
  console.log('[50] marker not found. Looking for number 50 in context...\n');

  // Alternative: look for "50" near feature-related text
  for (let i = 0; i < readable.length; i++) {
    const text = readable[i];
    if (text.includes('50') && text.length > 20 && text.length < 300) {
      // Check if it looks like feature data
      if (text.includes('Step') || text.includes('create') || text.includes('edit') || text.includes('delete')) {
        console.log('Potential match:', text);
      }
    }
  }
}

// Also list all category-like strings
console.log('\n\n=== All categories ===');
const seen = new Set();
for (const text of readable) {
  if (text.length < 50 && text.length > 3 && !text.includes('[')) {
    const lower = text.toLowerCase();
    if (['auth', 'dashboard', 'functional', 'navig', 'security', 'ui', 'feedback', 'ai', 'data'].some(k => lower.includes(k))) {
      if (!seen.has(text)) {
        seen.add(text);
        console.log(' ', text);
      }
    }
  }
}
