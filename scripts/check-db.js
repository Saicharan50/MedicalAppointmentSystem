#!/usr/bin/env node
/**
 * Verifies .env MySQL settings. Run from project root: npm run check-db
 */
require('dotenv').config();
const mysql = require('mysql2/promise');
const { formatDbError } = require('../src/dbError');

async function main() {
  const cfg = {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'medicalaisystem',
  };
  console.log(
    `Trying: user="${cfg.user}" db="${cfg.database}" ${cfg.host}:${cfg.port} (password ${cfg.password ? 'set' : 'EMPTY'})`
  );
  try {
    const conn = await mysql.createConnection(cfg);
    const [rows] = await conn.query('SELECT COUNT(*) AS n FROM doctors');
    await conn.end();
    console.log('OK — connected. doctors table rows:', rows[0].n);
    process.exit(0);
  } catch (e) {
    console.error('FAILED —', formatDbError(e));
    if (e.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('Tip: Open MySQL Workbench, use the same user/password/port, then mirror them in .env.');
    }
    process.exit(1);
  }
}

main();
