const express = require('express');
const { pool } = require('../db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

const config = require('../config');

router.get('/me', authRequired, async (req, res) => {
  try {
    // 1. First check if this ID belongs to a PATIENT record (precedence for patients)
    const [userRows] = await pool.execute(
      'SELECT id, email, full_name, role, phone, gender, age, address, blood_group, medical_conditions, allergies, guardian_name, guardian_phone, guardian_email, guardian_relationship, height_cm, weight_kg FROM users WHERE id = ?',
      [req.userId]
    );
    
    if (userRows.length > 0) {
      const user = userRows[0];
      // Special case: If user is also a doctor (demo overlap), merge info safely
      if (user.role === 'doctor') {
        const [docRows] = await pool.execute('SELECT name, specialty, hospital FROM doctors WHERE id = ?', [user.id]);
        if (docRows[0]) {
          return res.json({ ...user, full_name: docRows[0].name, specialty: docRows[0].specialty, hospital: docRows[0].hospital });
        }
      }
      return res.json(user);
    }
    
    // 2. Fallback to Doctor table if not in Users
    const [docOnly] = await pool.execute('SELECT id, name as full_name, specialty, hospital FROM doctors WHERE id = ?', [req.userId]);
    if (docOnly[0]) {
      const emails = { 1: 'doctor@medicalai.com', 2: 'rohit@medicalai.com', 3: 'sanjay@medicalai.com', 6: 'arjun.mehta@hospital.in' };
      return res.json({ ...docOnly[0], role: 'doctor', email: emails[req.userId] || config.doctor.email });
    }

    res.status(404).json({ error: 'Identity not found' });
  } catch (err) {
    res.status(500).json({ error: 'DB Error: ' + err.message });
  }
});

router.post('/update-vitals', authRequired, async (req, res) => {
  const { height_cm, weight_kg } = req.body;
  try {
    await pool.query(
      'UPDATE users SET height_cm = ?, weight_kg = ? WHERE id = ?',
      [height_cm, weight_kg, req.userId]
    );
    res.json({ message: 'Vitals updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update vitals' });
  }
});

router.put('/update-full-profile', authRequired, async (req, res) => {
  const {
    full_name, phone, gender, age, address, blood_group,
    medical_conditions, allergies, height_cm, weight_kg,
    guardian_name, guardian_phone, guardian_email, guardian_relationship
  } = req.body;

  try {
    const [result] = await pool.execute(
      `UPDATE users SET 
        full_name = ?, phone = ?, gender = ?, age = ?, address = ?, blood_group = ?,
        medical_conditions = ?, allergies = ?, height_cm = ?, weight_kg = ?,
        guardian_name = ?, guardian_phone = ?, guardian_email = ?, guardian_relationship = ?
       WHERE id = ?`,
      [
        full_name, phone, gender, age, address, blood_group,
        medical_conditions, allergies, height_cm, weight_kg,
        guardian_name, guardian_phone, guardian_email, guardian_relationship,
        req.userId
      ]
    );

    console.log(`[STORAGE] Profile Persisted for ID ${req.userId}. Result: ${result.affectedRows} affected.`);
    res.json({ success: true, message: 'Profile stored permanently' });
  } catch (err) {
    console.error('[STORAGE ERROR]', err);
    res.status(500).json({ error: 'Database failed to store: ' + err.message });
  }
});

module.exports = router;
