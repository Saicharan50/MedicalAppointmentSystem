const { pool } = require('./src/db');
async function run() {
  try {
    const [rows] = await pool.query('SELECT email FROM users LIMIT 5');
    console.log('Valid Emails:', rows.map(r => r.email).join(', '));
  } catch (e) {
    console.log('Error:', e.message);
  }
  process.exit(0);
}
run();
