const fs = require('fs');
const envContent = fs.readFileSync('.env', 'utf8');
const match = envContent.match(/DATABASE_URL="([^"]+)"/);
console.log('DATABASE_URL from .env:', match ? match[1] : 'not found');
console.log('DATABASE_URL env var:', process.env.DATABASE_URL || 'not set');
