const fs = require('fs');

const buffer = fs.readFileSync('features.db');
const readable = [];

let currentText = '';
for (let i = 0; i < buffer.length; i++) {
  const byte = buffer[i];
  if (byte >= 32 && byte <= 126) {
    currentText += String.fromCharCode(byte);
  } else {
    if (currentText.length > 5) {
      readable.push(currentText);
    }
    currentText = '';
  }
}

console.log('=== Searching for feature 96 ===\n');
const found = [];
for (const text of readable) {
  if (text.includes('96') || text.includes('nine six') || text.includes('ninety six')) {
    found.push(text);
  }
}

console.log(`Found ${found.length} matches containing "96":`);
found.slice(0, 50).forEach((f, i) => {
  console.log(`  [${i}] ${f}`);
});

// Also look around the number 96 for context
console.log('\n\n=== Searching for feature 95 and 97 for context ===\n');
for (const text of readable) {
  if ((text.includes('95') || text.includes('97')) && text.length > 20) {
    console.log(text);
  }
}
