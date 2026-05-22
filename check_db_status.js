const { pool } = require('./src/db');
async function check() {
  const [rows] = await pool.query('SELECT COUNT(*) as count FROM appointments');
  console.log('Total appointments:', rows[0].count);
  const [data] = await pool.query('SELECT * FROM appointments LIMIT 5');
  console.log('Sample data:', data);
  process.exit(0);
}
check();
