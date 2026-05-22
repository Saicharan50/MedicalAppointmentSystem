const express = require('express');
const { pool } = require('../db');
const { authRequired } = require('../middleware/auth');
const AppointmentRecommender = require('../services/appointmentAI');

const router = express.Router();
const aiRecommender = new AppointmentRecommender();

// Get AI recommendation for appointment
router.post('/recommend', async (req, res) => {
  try {
    // For testing, use user ID 1. In production, get from auth middleware
    const userId = 1; // req.user.id;
    const { symptoms, urgency = 'routine' } = req.body;

    // Get patient data including conditions and recent tracking
    const [conditions] = await pool.execute(
      'SELECT * FROM medical_conditions WHERE user_id = ? AND is_active = TRUE',
      [userId]
    );

    const [recentTracking] = await pool.execute(
      'SELECT * FROM health_tracking WHERE user_id = ? ORDER BY created_at DESC LIMIT 5',
      [userId]
    );

    const [userProfile] = await pool.execute(
      'SELECT age FROM users WHERE id = ?',
      [userId]
    );

    const patientData = {
      age: userProfile[0]?.age || 0,
      conditions,
      symptoms,
      recentTracking,
      urgency
    };

    const recommendation = await aiRecommender.recommendAppointment(patientData);

    // Get available doctors for the recommended specialty
    const [doctors] = await pool.execute(
      'SELECT * FROM doctors WHERE specialty = ?',
      [recommendation.recommended_specialty]
    );

    res.json({
      success: true,
      recommendation,
      available_doctors: doctors
    });

  } catch (error) {
    console.error('AI recommendation error:', error);
    res.status(500).json({ error: 'Failed to get AI recommendation' });
  }
});

// Book appointment with AI recommendation
router.post('/book-ai', authRequired, async (req, res) => {
  try {
    const userId = req.userId;
    const {
      doctor_id,
      slot_at,
      symptoms,
      notes,
      ai_recommendation,
      urgency = 'routine'
    } = req.body;

    // Validate required fields
    if (!doctor_id || !slot_at) {
      return res.status(400).json({ error: 'Doctor ID and appointment time are required' });
    }

    // Get AI recommendation if not provided
    let recommendation = ai_recommendation;
    if (!recommendation) {
      const [conditions] = await pool.execute(
        'SELECT * FROM medical_conditions WHERE user_id = ? AND is_active = TRUE',
        [userId]
      );

      const [recentTracking] = await pool.execute(
        'SELECT * FROM health_tracking WHERE user_id = ? ORDER BY created_at DESC LIMIT 5',
        [userId]
      );

      const [userProfile] = await pool.execute(
        'SELECT age FROM users WHERE id = ?',
        [userId]
      );

      const patientData = {
        age: userProfile[0]?.age || 0,
        conditions,
        symptoms,
        recentTracking,
        urgency
      };

      recommendation = await aiRecommender.recommendAppointment(patientData);
    }

    // Generate unique token ID
    const tokenId = aiRecommender.generateToken();

    // Get doctor details
    const [doctor] = await pool.execute(
      'SELECT * FROM doctors WHERE id = ?',
      [doctor_id]
    );

    if (!doctor.length) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    // Insert appointment with AI recommendation data
    const [result] = await pool.execute(`
      INSERT INTO appointments (
        user_id, doctor_id, token_id, slot_at, notes,
        ai_recommended_specialty, ai_recommended_doctor, ai_urgency_level,
        ai_reasoning, ai_estimated_duration, ai_confidence_score
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      userId,
      doctor_id,
      tokenId,
      slot_at,
      notes || null,
      recommendation.recommended_specialty,
      recommendation.recommended_doctor,
      recommendation.urgency_level,
      recommendation.reasoning,
      recommendation.estimated_duration,
      0.85 // Default confidence score
    ]);

    res.json({
      success: true,
      appointment_id: result.insertId,
      token_id: tokenId,
      doctor: doctor[0],
      appointment_time: slot_at,
      ai_recommendation: recommendation,
      message: 'Appointment booked successfully with AI recommendation'
    });

  } catch (error) {
    console.error('AI booking error:', error);
    res.status(500).json({ error: 'Failed to book appointment' });
  }
});

// Get appointment by token ID
router.get('/token/:tokenId', authRequired, async (req, res) => {
  try {
    const { tokenId } = req.params;
    const userId = req.userId;

    const [appointments] = await pool.execute(`
      SELECT a.*, d.name as doctor_name, d.specialty, d.hospital, d.phone as doctor_phone
      FROM appointments a
      JOIN doctors d ON a.doctor_id = d.id
      WHERE a.token_id = ? AND a.user_id = ?
    `, [tokenId, userId]);

    if (!appointments.length) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    res.json({
      success: true,
      appointment: appointments[0]
    });

  } catch (error) {
    console.error('Token lookup error:', error);
    res.status(500).json({ error: 'Failed to lookup appointment' });
  }
});

// Get user's AI-recommended appointments
router.get('/my-appointments', authRequired, async (req, res) => {
  try {
    const userId = req.userId;

    const [appointments] = await pool.execute(`
      SELECT a.*, d.name as doctor_name, d.specialty, d.hospital
      FROM appointments a
      JOIN doctors d ON a.doctor_id = d.id
      WHERE a.user_id = ?
      ORDER BY a.slot_at DESC
    `, [userId]);

    res.json({
      success: true,
      appointments
    });

  } catch (error) {
    console.error('Get appointments error:', error);
    res.status(500).json({ error: 'Failed to get appointments' });
  }
});

// Get available time slots for a doctor
router.get('/slots/:doctorId', authRequired, async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { date } = req.query;

    // For demo purposes, generate available slots
    const targetDate = date || new Date().toISOString().split('T')[0];
    const slots = [];

    // Generate slots from 9 AM to 5 PM, every 30 minutes
    for (let hour = 9; hour <= 16; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const slotTime = new Date(`${targetDate}T${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}:00`);
        
        // Skip past times
        if (slotTime > new Date()) {
          slots.push({
            time: slotTime.toISOString(),
            available: Math.random() > 0.3 // 70% availability for demo
          });
        }
      }
    }

    res.json({
      success: true,
      doctor_id: doctorId,
      date: targetDate,
      slots
    });

  } catch (error) {
    console.error('Get slots error:', error);
    res.status(500).json({ error: 'Failed to get available slots' });
  }
});

// Cancel appointment
router.put('/cancel/:appointmentId', authRequired, async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const userId = req.userId;

    const [result] = await pool.execute(
      'UPDATE appointments SET status = ? WHERE id = ? AND user_id = ?',
      ['cancelled', appointmentId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Appointment not found or already cancelled' });
    }

    res.json({
      success: true,
      message: 'Appointment cancelled successfully'
    });

  } catch (error) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({ error: 'Failed to cancel appointment' });
  }
});

module.exports = router;
