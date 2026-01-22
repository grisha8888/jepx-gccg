const d = new Date();
const end = d.toISOString().split('T')[0];
d.setDate(d.getDate() - 30);
const start = d.toISOString().split('T')[0];
console.log(`${start},${end}`);
