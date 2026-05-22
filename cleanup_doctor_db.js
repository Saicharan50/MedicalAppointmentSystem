const { pool } = require('./src/db');
const config = require('./src/config');

async function cleanup() {
  try {
    console.log(`Cleaning up doctor credentials for: ${config.doctor.email}`);
    const [result] = await pool.query('DELETE FROM users WHERE email = ?', [config.doctor.email]);
    console.log(`Deleted ${result.affectedRows} doctor record(s) from users table.`);
    console.log('Doctor credentials are now handled securely in the application code (src/routes/auth.js).');
  } catch (e) {
    console.error('Error during cleanup:', e.message);
  }
  process.exit(0);
}

cleanup();
