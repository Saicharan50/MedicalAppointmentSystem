const { pool } = require('./src/db');
const fs = require('fs');

async function runCheck() {
  try {
    const [rows] = await pool.query('SELECT email, full_name FROM users');
    const output = JSON.stringify(rows, null, 2);
    fs.writeFileSync('db_check.txt', '--- USERS IN DATABASE ---\n' + output);
  } catch (e) {
    fs.writeFileSync('db_check.txt', 'Error: ' + e.message);
  }
  process.exit(0);
}
runCheck();
