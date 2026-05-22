const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const config = require('../config');
const { formatDbError } = require('../dbError');

const router = express.Router();

router.post('/register', async (req, res) => {
  const { 
    email, password, full_name, phone, gender, age, address, blood_group, 
    medical_conditions, allergies, guardian 
  } = req.body || {};
  
  if (!email || !password || !full_name || !phone) {
    return res.status(400).json({ error: 'Email, password, name, and phone are required' });
  }
  const g = ['male', 'female', 'other'].includes(gender) ? gender : 'other';
  const gName = guardian?.name || '';
  const gPhone = guardian?.phone || '';
  const gEmail = guardian?.email || '';
  const gRel = guardian?.relationship || '';

  try {
    const hash = await bcrypt.hash(password, 10);
    const [r] = await pool.query(
      `INSERT INTO users (
        email, password_hash, full_name, phone, gender, age, address, blood_group, 
        medical_conditions, allergies, guardian_name, guardian_phone, guardian_email, guardian_relationship
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        email, hash, full_name, phone, g, age, address, blood_group, 
        medical_conditions, allergies, gName, gPhone, gEmail, gRel
      ]
    );
    res.status(201).json({ id: r.insertId, message: 'Registered successfully' });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email already registered' });
    }
    console.error('[register]', e);
    res.status(500).json({ error: 'Registration failed: ' + formatDbError(e) });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  try {
    // Static Doctor Bypass (No doctor credentials in database)
    if (email === config.doctor.email && password === config.doctor.password) {
      const token = jwt.sign(
        { sub: 1, name: 'Dr. Ananya Sharma', email: email, role: 'doctor' }, 
        config.jwtSecret(), 
        { expiresIn: '7d' }
      );
      return res.json({
        token,
        user: {
          id: 1,
          email: email,
          full_name: 'Dr. Ananya Sharma',
          role: 'doctor'
        },
      });
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE email = :e LIMIT 1', { e: email });
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { sub: user.id, name: user.full_name, email: user.email }, 
      config.jwtSecret(), 
      { expiresIn: '7d' }
    );
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        gender: user.gender,
        guardian_name: user.guardian_name,
      },
    });
  } catch (e) {
    console.error('[login]', e);
    res.status(500).json({ error: 'Login failed: ' + formatDbError(e) });
  }
});

module.exports = router;
