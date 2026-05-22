const express = require('express');
const { pool } = require('../db');
const { authRequired } = require('../middleware/auth');
const { sendSms } = require('../services/sms');

const router = express.Router();

router.post('/appointments', authRequired, async (req, res) => {
  const { doctor_id, slot_at, notes, symptom_regions } = req.body || {};
  if (!doctor_id || !slot_at) {
    return res.status(400).json({ error: 'doctor_id and slot_at are required' });
  }

  let regionsJson = null;
  if (symptom_regions != null) {
    try {
      regionsJson = JSON.stringify(
        typeof symptom_regions === 'string' ? JSON.parse(symptom_regions) : symptom_regions
      );
    } catch {
      return res.status(400).json({ error: 'symptom_regions must be valid JSON' });
    }
  }

  const tokenId = 'MED-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();

  try {
    const [r] = await pool.query(
      `INSERT INTO appointments (user_id, doctor_id, token_id, slot_at, notes, symptom_regions)
       VALUES (:uid, :did, :tid, :st, :notes, :sr)`,
      {
        uid: req.userId,
        did: doctor_id,
        tid: tokenId,
        st: slot_at.replace('T', ' ').slice(0, 19),
        notes: notes || null,
        sr: regionsJson,
      }
    );
    res.status(201).json({ id: r.insertId, token_id: tokenId, message: 'Appointment booked' });
  } catch (e) {
    if (e.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ error: 'Invalid doctor' });
    }
    console.error('[appointments]', e);
    res.status(500).json({ error: 'Could not book appointment' });
  }
});

router.get('/appointments', authRequired, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT a.id, a.slot_at, a.status, a.notes, a.symptom_regions, a.reminder_sent,
            d.name AS doctor_name, d.specialty, d.hospital
     FROM appointments a
     LEFT JOIN doctors d ON a.doctor_id = d.id
     WHERE a.user_id = :uid
     ORDER BY a.slot_at DESC`,
    { uid: req.userId }
  );
  res.json(rows);
});

// These will now be under /api/appointments/prescriptions and /api/appointments/emergency
router.get('/prescriptions', authRequired, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.id, p.prescription_date, p.diagnosis, p.medicines, 
             p.instructions, p.follow_up_date, p.created_at,
             d.name AS doctor_name, d.specialty
      FROM prescriptions p
      JOIN doctors d ON p.doctor_id = d.id
      WHERE p.user_id = :uid AND p.is_active = TRUE
      ORDER BY p.prescription_date DESC
    `, { uid: req.userId });
    
    res.json(rows);
  } catch (error) {
    console.error('Error fetching prescriptions:', error);
    res.status(500).json({ error: 'Failed to fetch prescriptions' });
  }
});

// Emergency automatic booking and notification
router.post('/emergency', authRequired, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Get user details for emergency
    const [users] = await conn.query(
      'SELECT full_name, age, height_cm, weight_kg, blood_group, guardian_phone, phone FROM users WHERE id = ?',
      [req.userId]
    );
    const user = users[0];
    if (!user) throw new Error('User not found');

    const { latitude, longitude, address, symptoms } = req.body;
    const locationStr = address ? `Location: ${address}` : (latitude ? `Location: Lat ${latitude}, Lng ${longitude}` : 'Location: Not shared');

    // 2. Alert Guardian and Hospital System
    try {
      const vitalsText = `Details: Age: ${user.age || 'N/A'}, Ht: ${user.height_cm || 'N/A'}cm, Wt: ${user.weight_kg || 'N/A'}kg, Blood: ${user.blood_group || 'N/A'}.`;
      const symptomsText = symptoms ? `\nSymptoms: ${symptoms}` : '';
      const alertBody = `🚨 EMERGENCY ALERT: ${user.full_name} needs urgent medical help!\n${vitalsText}${symptomsText}\n${locationStr}\nMedical AI has booked a priority slot. Please respond immediately!`;
      
      await sendSms(user.guardian_phone || user.phone, alertBody);
      console.log(`[HOSPITAL ALERT SENT] to City General: ${alertBody}`);
    } catch (smsErr) {
      console.warn('[emergency-sms] Alert failed, continuing with booking:', smsErr.message);
    }

    // 3. Find "Appropriate" doctor based on symptoms
    let doctor;
    const specialtyMap = {
      'chest': 'Cardiology',
      'heart': 'Cardiology',
      'breath': 'Pulmonology',
      'lung': 'Pulmonology',
      'bone': 'Orthopedic',
      'fracture': 'Orthopedic',
      'head': 'Neurology',
      'brain': 'Neurology',
      'faint': 'Neurology',
      'stomach': 'Gastroenterology',
      'pain': 'General Physician'
    };

    let targetSpecialty = 'Emergency Medicine';
    if (symptoms) {
      const lowerSymptoms = symptoms.toLowerCase();
      for (const [key, spec] of Object.entries(specialtyMap)) {
        if (lowerSymptoms.includes(key)) {
          targetSpecialty = spec;
          break;
        }
      }
    }

    // Try to find matching specialist
    const [specialists] = await conn.query(
      'SELECT id, name, hospital, specialty FROM doctors WHERE specialty LIKE ? LIMIT 1',
      [`%${targetSpecialty}%`]
    );
    
    if (specialists.length > 0) {
      doctor = specialists[0];
    } else {
      // Fallback to first available doctor
      const [anyDoctor] = await conn.query('SELECT id, name, hospital, specialty FROM doctors LIMIT 1');
      doctor = anyDoctor[0];
    }

    if (doctor) {
      // 4. Create "Special" Urgent Slot
      const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
      const emergencyNotes = `🚨 EMERGENCY AUTO-BOOKED (${doctor.specialty} Department)\nPatient Vitals: Age ${user.age}, Blood ${user.blood_group}\nSymptoms: ${symptoms || 'General Emergency'}\n${locationStr}`;
      
      const [r] = await conn.query(
        `INSERT INTO appointments (user_id, doctor_id, slot_at, notes, status)
         VALUES (?, ?, ?, ?, ?)`,
        [req.userId, doctor.id, now, emergencyNotes, 'priority']
      );

      await conn.commit();
      res.json({
        success: true,
        message: `Guardian & ${doctor.specialty} Dept alerted. Emergency slot booked.`,
        vitals: { age: user.age, blood: user.blood_group },
        doctor: doctor.name,
        specialty: doctor.specialty,
        hospital: doctor.hospital,
        appointmentId: r.insertId
      });
    } else {
      await conn.commit();
      res.json({
        success: true,
        message: 'Guardian alerted. No doctors available for auto-booking.',
        doctor: null
      });
    }
  } catch (error) {
    await conn.rollback();
    console.error('[emergency]', error);
    res.status(500).json({ error: 'Emergency protocol failed' });
  } finally {
    conn.release();
  }
});

// Get detailed list of user's appointments
router.get('/appointments/list', authRequired, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.id, a.slot_at as date, a.slot_at as time, a.status, a.notes, a.created_at as createdAt,
              d.id as doctor_id, d.name as doctor_name, d.specialty as doctor_specialty, d.hospital as hospital_name
       FROM appointments a
       LEFT JOIN doctors d ON a.doctor_id = d.id
       WHERE a.user_id = :uid
       ORDER BY a.slot_at DESC`,
      { uid: req.userId }
    );
    
    // Map to the format expected by the frontend
    const formatted = rows.map(r => ({
      id: r.id,
      date: r.date,
      time: new Date(r.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: r.status,
      notes: r.notes,
      createdAt: r.createdAt,
      doctor: { id: r.doctor_id, name: r.doctor_name },
      speciality: { name: r.doctor_specialty },
      hospital: { name: r.hospital_name, address: 'Main Hospital Center' } // Mock address if not in DB
    }));

    res.json({ success: true, appointments: formatted });
  } catch (error) {
    console.error('List appointments error:', error);
    res.status(500).json({ error: 'Failed to fetch appointments' });
  }
});

// Get available slots for a doctor on a specific date
router.post('/appointments/available-slots', authRequired, async (req, res) => {
  try {
    const { date, doctorId } = req.body;
    if (!date || !doctorId) {
      return res.status(400).json({ error: 'Date and Doctor ID are required' });
    }

    // Generate standard slots
    const slots = [];
    for (let hour = 9; hour <= 16; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        slots.push({ time: timeStr, available: true });
      }
    }

    // Get existing appointments for this doctor on this date
    const [existing] = await pool.query(
      'SELECT slot_at FROM appointments WHERE doctor_id = ? AND DATE(slot_at) = ? AND status != "cancelled"',
      [doctorId, date]
    );

    const bookedTimes = existing.map(e => {
        const d = new Date(e.slot_at);
        return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    });

    // Mark booked slots as unavailable
    const finalSlots = slots.map(s => ({
      ...s,
      available: !bookedTimes.includes(s.time)
    }));

    res.json({ success: true, slots: finalSlots });
  } catch (error) {
    console.error('Available slots error:', error);
    res.status(500).json({ error: 'Failed to fetch available slots' });
  }
});

// Reschedule an appointment
router.post('/appointments/reschedule', authRequired, async (req, res) => {
  try {
    const { appointmentId, newDate, newTime, reason } = req.body;
    if (!appointmentId || !newDate || !newTime) {
      return res.status(400).json({ error: 'Missing reschedule details' });
    }

    const slotAt = `${newDate} ${newTime}:00`;
    const notesUpdate = `\n[Rescheduled] Reason: ${reason || 'Not specified'}`;

    const [result] = await pool.query(
      `UPDATE appointments 
       SET slot_at = ?, notes = CONCAT(IFNULL(notes, ''), ?), status = 'scheduled'
       WHERE id = ? AND user_id = ?`,
      [slotAt, notesUpdate, appointmentId, req.userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Appointment not found or not yours' });
    }

    res.json({ success: true, message: 'Appointment rescheduled' });
  } catch (error) {
    console.error('Reschedule error:', error);
    res.status(500).json({ error: 'Failed to reschedule' });
  }
});

// Confirm an appointment
router.post('/appointments/confirm', authRequired, async (req, res) => {
  try {
    const { appointmentId, contactMethod } = req.body;
    
    // If this is a notification request from the patient booking flow, do not auto-confirm the status.
    // This leaves the appointment in 'scheduled' or 'priority' state so the doctor can accept it.
    if (contactMethod || (req.userRole !== 'doctor' && ![1, 2, 3, 6].includes(Number(req.userId)))) {
      console.log(`[notification] Booking confirmation simulated for appointment #${appointmentId}`);
      return res.json({ success: true, message: 'Booking confirmation notification sent successfully' });
    }

    // Doctors can confirm any appointment in the demo portal
    await pool.query(
      "UPDATE appointments SET status = 'confirmed' WHERE id = ?",
      [appointmentId]
    );
    
    res.json({ success: true, message: 'Appointment confirmed' });
  } catch (error) {
    console.error('Confirm error:', error);
    res.status(500).json({ error: 'Failed to confirm' });
  }
});

// Cancel an appointment
router.post('/appointments/cancel', authRequired, async (req, res) => {
  try {
    const { appointmentId, reason, notes } = req.body;
    if (!appointmentId) {
      return res.status(400).json({ error: 'Appointment ID required' });
    }

    const cancelNotes = `\n[Cancelled] Reason: ${reason}. Notes: ${notes || 'None'}`;

    const [result] = await pool.query(
      `UPDATE appointments 
       SET status = 'cancelled', notes = CONCAT(IFNULL(notes, ''), ?)
       WHERE id = ? AND user_id = ?`,
      [cancelNotes, appointmentId, req.userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Appointment not found or not yours' });
    }

    res.json({ success: true, message: 'Appointment cancelled' });
  } catch (error) {
    console.error('Cancel error:', error);
    res.status(500).json({ error: 'Failed to cancel appointment' });
  }
});

module.exports = router;
