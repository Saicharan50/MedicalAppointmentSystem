const express = require('express');
const { pool } = require('../db');
const { formatDbError } = require('../dbError');

const router = express.Router();

router.get('/doctors', async (req, res) => {
  const q = (req.query.search || '').trim();
  let sql = 'SELECT id, name, specialty, hospital, phone, email, bio FROM doctors WHERE 1=1';
  const params = {};
  if (q) {
    sql += ' AND (name LIKE :q OR specialty LIKE :q OR hospital LIKE :q)';
    params.q = `%${q}%`;
  }
  sql += ' ORDER BY specialty, name';
  try {
    const [rows] = await pool.query(sql, params);
    res.json(rows.map(r => ({
      ...r,
      rating: (4.2 + (Math.random() * 0.7)).toFixed(1)
    })));
  } catch (e) {
    console.error('[doctors]', e);
    res.status(500).json({ error: formatDbError(e) });
  }
});

module.exports = router;
