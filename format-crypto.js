const fs = require('fs');
const code = fs.readFileSync('node_modules/better-auth/dist/crypto.js', 'utf8');
const formatted = code
  .replace(/;/g, ';\n')
  .replace(/{/g, '{\n')
  .replace(/}/g, '\n}')
  .replace(/\n\s*\n/g, '\n');
console.log(formatted);
