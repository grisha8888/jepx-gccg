const postgres = require('./node_modules/.pnpm/postgres@3.4.8/node_modules/postgres');
const sql = postgres('postgresql://postgres:postgres@localhost:5433/jepx_shadow_trading');
sql`SELECT id, priority, category, name, description, passes, in_progress FROM features WHERE id = 137`.then(result => {
  console.log(JSON.stringify(result, null, 2));
}).catch(err => {
  console.error('Error:', err);
}).finally(() => {
  sql.end();
});
