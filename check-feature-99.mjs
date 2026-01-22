import { Pool } from 'pg';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/shadowtrading'
});

const result = await pool.query('SELECT * FROM features WHERE id = 99');
console.log(JSON.stringify(result.rows[0], null, 2));

await pool.end();
