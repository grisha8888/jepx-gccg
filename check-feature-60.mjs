import { Pool } from 'pg';

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  database: 'shadow_trading',
  user: 'postgres',
  password: 'postgres'
});

const result = await pool.query(
  'SELECT id, priority, category, name, description, steps, passes, in_progress FROM features WHERE id = 60'
);

if (result.rows.length > 0) {
  console.log(JSON.stringify(result.rows[0], null, 2));
} else {
  console.log('Feature #60 not found');
}

await pool.end();
