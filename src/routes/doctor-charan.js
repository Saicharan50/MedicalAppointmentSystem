const express = require('express');
const router = express.Router();
const { pool: db } = require('../db');
const { authRequired } = require('../middleware/auth');

// Public Seed Route - CALL THIS TO FIX THE "NO INFO" ISSUE
router.get('/public-seed', async (req, res) => {
  try {
    // 1. Ensure a doctor exists
    let [doctors] = await db.execute('SELECT id FROM doctors WHERE id = 1');
    if (!doctors.length) {
      await db.execute("INSERT INTO doctors (id, name, specialty, hospital) VALUES (1, 'Dr. Ananya Sharma', 'General Medicine', 'City General Hospital')");
    }
    let [mehta] = await db.execute('SELECT id FROM doctors WHERE id = 6');
    if (!mehta.length) {
      await db.execute("INSERT INTO doctors (id, name, specialty, hospital, phone, email) VALUES (6, 'Dr. Arjun Mehta', 'Neurology', 'Neuro Care Hospital', '+91-9000010006', 'arjun.mehta@hospital.in')");
    }

    // 2. Ensure a patient exists
    let [users] = await db.execute('SELECT id FROM users LIMIT 1');
    let userId;
    if (!users.length) {
      const [result] = await db.execute("INSERT INTO users (full_name, email, role) VALUES ('Test Patient', 'patient@test.com', 'user')");
      userId = result.insertId;
    } else {
      userId = users[0].id;
    }

    // 3. Create sample appointments
    const now = new Date();
    const slots = [
      { offset: 1, note: 'Regular follow-up for seasonal allergies.', status: 'scheduled' },
      { offset: 2, note: '🚨 EMERGENCY DEMO: Severe symptoms reported.', status: 'priority' },
      { offset: -24, note: 'Completed: Routine heart health screening.', status: 'completed' }
    ];

    for (const slot of slots) {
      const d = new Date(now);
      d.setHours(d.getHours() + slot.offset);
      const slotStr = d.toISOString().slice(0, 19).replace('T', ' ');
      const tokenId = 'DEMO-' + Math.random().toString(36).substr(2, 9).toUpperCase();
      
      await db.execute(`
        INSERT INTO appointments (user_id, doctor_id, token_id, slot_at, status, notes)
        VALUES (?, 1, ?, ?, ?, ?)
      `, [userId, tokenId, slotStr, slot.status, slot.note]);
    }

    res.json({ success: true, message: 'Demo data seeded successfully! Please refresh your dashboard.' });
  } catch (error) {
    console.error('Seed error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get doctor's appointments
router.get('/appointments', authRequired, async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];
    
    let query = `
      SELECT a.id, a.slot_at, a.status, a.notes, a.symptom_regions,
             u.full_name as patient_name, u.email as patient_email, u.phone as patient_phone,
             u.age as patient_age, u.blood_group, u.medical_conditions, u.allergies,
             u.guardian_name, u.guardian_phone, u.height_cm, u.weight_kg,
             d.name as doctor_name
      FROM appointments a
      LEFT JOIN users u ON a.user_id = u.id
      LEFT JOIN doctors d ON a.doctor_id = d.id
      WHERE 1=1
    `;
    let params = [];

    // GLOBAL SEARCH: Show all appointments in the system for the demo
    query += ` AND 1=1 `;
    console.log('[STABILITY] Demo Mode: Loading all system-wide appointments.');
    
    console.log('[DEBUG] Fetching appointments for doctor ID:', req.userId || 1);


    if (date) {
      query += ` AND DATE(a.slot_at) = ? `;
      params.push(date);
    } else {
      // Show currently active categories for the main view
      query += ` AND a.status IN ('scheduled', 'confirmed', 'priority', 'completed') `;
    }

    query += ` ORDER BY a.slot_at DESC `;
    
    const [appointments] = await db.execute(query, params);
    
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reschedule an appointment
router.put('/appointments/:id/reschedule', authRequired, async (req, res) => {
  try {
    const { id } = req.params;
    const { new_slot_at, reason } = req.body;
    
    const [result] = await db.execute(`
      UPDATE appointments 
      SET slot_at = ?, notes = CONCAT(IFNULL(notes, ''), '\\nRescheduled for: ', ?, '. Reason: ', ?)
      WHERE id = ?
    `, [new_slot_at, new_slot_at, reason || 'Doctor requested reschedule', id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Appointment not found' });
    }
    
    res.json({ success: true, message: 'Appointment rescheduled successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Issue a prescription
router.post('/prescriptions', authRequired, async (req, res) => {
  try {
    const {
      appointmentId,
      userId, // Allow direct Patient ID
      diagnosis,
      conditionSeverity,
      treatmentDuration,
      medicines,
      instructions,
      sideEffects,
      precautions,
      followUpDate,
      emergencyInstructions,
      isCriticalMedication,
      requiresSeniorMonitoring
    } = req.body;
    let patient_user_id = userId;
    let patient_name = 'Patient';
    let patient_age = 30;
    let patient_doctor_id = req.userId || 1; // Default to current doctor

    if (appointmentId) {
      // Validate appointment exists
      const [appointment] = await db.execute(`
        SELECT a.user_id, a.doctor_id, u.full_name as patient_name, u.age
        FROM appointments a
        JOIN users u ON a.user_id = u.id
        WHERE a.id = ?
      `, [appointmentId]);
      
      if (appointment.length > 0) {
        patient_user_id = appointment[0].user_id;
        patient_doctor_id = appointment[0].doctor_id;
        patient_name = appointment[0].patient_name;
        patient_age = appointment[0].age;
      }
    } else if (userId) {
      // Fetch patient details by ID
      const [user] = await db.execute('SELECT full_name, age FROM users WHERE id = ?', [userId]);
      if (user.length > 0) {
        patient_name = user[0].full_name;
        patient_age = user[0].age;
      } else {
        return res.status(404).json({ error: 'Patient ID not found' });
      }
    } else {
      return res.status(400).json({ error: 'Either Appointment ID or Patient ID is required' });
    }

    const user_id = patient_user_id;
    const doctor_id = patient_doctor_id;
    const age = patient_age;

    // Create comprehensive prescription object
    const prescriptionData = {
      medicines,
      instructions,
      sideEffects,
      precautions,
      emergencyInstructions,
      conditionSeverity,
      treatmentDuration,
      isCriticalMedication: isCriticalMedication || false,
      requiresSeniorMonitoring: requiresSeniorMonitoring || (age > 50),
      issuedAt: new Date().toISOString()
    };

    // 1. Insert prescription record
    const [result] = await db.execute(`
      INSERT INTO prescriptions (
        appointment_id, user_id, doctor_id, prescription_date,
        diagnosis, medicines, instructions, follow_up_date
      ) VALUES (?, ?, ?, CURDATE(), ?, ?, ?, ?)
    `, [
      appointmentId, user_id, doctor_id,
      diagnosis, JSON.stringify(prescriptionData), instructions, followUpDate
    ]);

    // 2. Create permanent Treatment Record (Encounter Log)
    await db.execute(`
      INSERT INTO treatment_records (
        patient_id, doctor_id, appointment_id, visit_date, diagnosis, treatment_plan
      ) VALUES (?, ?, ?, CURDATE(), ?, ?)
    `, [user_id, doctor_id, appointmentId, diagnosis, instructions]);

    // 3. Update appointment status to indicate treatment completion
    if (appointmentId) {
      await db.execute(`
        UPDATE appointments 
        SET notes = CONCAT(IFNULL(notes, ''), '\nTreatment provided & prescription issued.'), status = 'completed'
        WHERE id = ?
      `, [appointmentId]);
    }

    // Send special alerts for critical/senior cases
    if (isCriticalMedication || age > 50) {
      const [user] = await db.execute(`
        SELECT guardian_phone, guardian_name FROM users WHERE id = ?
      `, [user_id]);
      
      if (user[0] && user[0].guardian_phone) {
        let alertMessage = `🏥 PRESCRIPTION ALERT: ${patient_name} (${age} years) has been prescribed `;
        
        if (isCriticalMedication) {
          alertMessage += `critical medication: ${medicines.map(m => m.name).join(', ')}. `;
        }
        
        if (age > 50) {
          alertMessage += `Enhanced monitoring enabled for senior patient. `;
        }
        
        alertMessage += `Please help ensure proper medication adherence. — Medical AI System`;
        
        // Send SMS alert
        try {
          const { sendSms } = require('../services/sms');
          await sendSms(user[0].guardian_phone, alertMessage);
          console.log(`[prescription-alert] Guardian alerted for ${patient_name} - ${isCriticalMedication ? 'critical' : ''}${age > 50 ? 'senior' : ''} prescription`);
        } catch (error) {
          console.error('Failed to send prescription alert:', error);
        }
      }
    }

    res.json({
      success: true,
      prescriptionId: result.insertId,
      message: 'Comprehensive prescription issued successfully',
      monitoringAlerts: {
        criticalMedication: isCriticalMedication,
        seniorMonitoring: age > 50 || requiresSeniorMonitoring
      }
    });
  } catch (error) {
    console.error('Prescription error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get patient medical history (diagnoses and prescriptions)
router.get('/patient/:id/history', authRequired, async (req, res) => {
  try {
    const { id } = req.params;
    const [history] = await db.execute(`
      SELECT p.id, p.prescription_date as date, p.diagnosis, p.medicines, p.instructions,
             d.name as doctor_name
      FROM prescriptions p
      JOIN doctors d ON p.doctor_id = d.id
      WHERE p.user_id = ?
      ORDER BY p.prescription_date DESC
    `, [id]);
    
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all patients for a doctor (for demo purposes - in real app, this would be filtered by appointments)
router.get('/patients', authRequired, async (req, res) => {
  try {
    const [patients] = await db.execute(`
      SELECT DISTINCT u.id, u.full_name, u.email, u.phone, u.gender
      FROM users u
      JOIN appointments a ON u.id = a.user_id
      WHERE a.status = 'completed'
      ORDER BY u.full_name
    `);
    res.json(patients);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Certify a medical condition for a patient
router.post('/certify-condition', authRequired, async (req, res) => {
  try {
    const {
      user_id,
      doctor_id,
      condition_name,
      condition_code,
      severity = 'moderate',
      diagnosis_date,
      notes
    } = req.body;

    // Validate that the user exists
    const [userCheck] = await db.execute('SELECT id FROM users WHERE id = ?', [user_id]);
    if (userCheck.length === 0) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    // Insert the certified condition
    const [result] = await db.execute(`
      INSERT INTO medical_conditions (
        user_id, doctor_id, condition_name, condition_code,
        severity, diagnosis_date, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      user_id, doctor_id, condition_name, condition_code,
      severity, diagnosis_date, notes
    ]);

    res.json({ 
      id: result.insertId, 
      message: 'Medical condition certified successfully',
      condition: {
        id: result.insertId,
        user_id,
        doctor_id,
        condition_name,
        severity,
        diagnosis_date
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all conditions certified by a specific doctor
router.get('/certified-conditions/:doctorId', authRequired, async (req, res) => {
  try {
    const doctorId = req.params.doctorId;
    const [conditions] = await db.execute(`
      SELECT mc.*, u.full_name as patient_name, u.email as patient_email
      FROM medical_conditions mc
      JOIN users u ON mc.user_id = u.id
      WHERE mc.doctor_id = ? AND mc.is_active = TRUE
      ORDER BY mc.certified_at DESC
    `, [doctorId]);
    
    res.json(conditions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update condition status (activate/deactivate)
router.put('/conditions/:conditionId/status', authRequired, async (req, res) => {
  try {
    const conditionId = req.params.conditionId;
    const { is_active } = req.body;
    
    await db.execute(`
      UPDATE medical_conditions 
      SET is_active = ?, updated_at = NOW()
      WHERE id = ?
    `, [is_active, conditionId]);
    
    res.json({ success: true, message: 'Condition status updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get patient's health tracking history
router.get('/patient-tracking/:userId/:conditionId', authRequired, async (req, res) => {
  try {
    const { userId, conditionId } = req.params;
    
    const [tracking] = await db.execute(`
      SELECT ht.*, mc.condition_name, mc.severity
      FROM health_tracking ht
      JOIN medical_conditions mc ON ht.condition_id = mc.id
      WHERE ht.user_id = ? AND ht.condition_id = ?
      ORDER BY ht.created_at DESC
      LIMIT 100
    `, [userId, conditionId]);
    
    res.json(tracking);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get real-time priority/emergency alerts for doctor
router.get('/emergencies', authRequired, async (req, res) => {
  try {
    const [emergencies] = await db.execute(`
      SELECT a.id, a.slot_at, a.notes, a.status,
             u.full_name as patient_name, u.age, u.blood_group, u.phone as patient_phone
      FROM appointments a
      JOIN users u ON a.user_id = u.id
      WHERE (a.status = 'priority' OR a.notes LIKE '%EMERGENCY%')
      AND a.status NOT IN ('confirmed', 'completed', 'cancelled')
      AND (a.doctor_id = ? OR a.doctor_id IS NULL OR 1=1) 
      ORDER BY a.slot_at DESC
      LIMIT 100
    `, [req.userId || 1]);
    
    res.json(emergencies);
  } catch (error) {
    console.error('Doctor emergencies fetch error:', error);
    res.status(500).json({ error: error.message });
  }
});


module.exports = router;
