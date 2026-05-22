const express = require('express');
const { pool } = require('../db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

// Test endpoint without authentication
router.get('/test', (req, res) => {
  res.json({ message: 'AI Booking route is working!' });
});

// AI recommendation - no auth required for testing
router.post('/recommend', async (req, res) => {
  try {
    const { symptoms, urgency = 'routine' } = req.body;

    if (!symptoms || !symptoms.trim()) {
      return res.status(400).json({ error: 'Symptoms are required' });
    }

    // Simple rule-based recommendation system
    const symptomsLower = symptoms.toLowerCase();
    let recommendation = {
      recommended_specialty: 'General Medicine',
      recommended_doctor: 'Dr. Ananya Sharma',
      urgency_level: 'ROUTINE',
      reasoning: 'Based on your symptoms, a general medicine consultation is recommended.',
      estimated_duration: '30 minutes'
    };

    // Emergency symptoms
    if (symptomsLower.includes('chest pain') || symptomsLower.includes('difficulty breathing') || 
        symptomsLower.includes('severe bleeding') || symptomsLower.includes('unconscious')) {
      recommendation = {
        recommended_specialty: 'Emergency Medicine',
        recommended_doctor: 'Dr. Ananya Sharma',
        urgency_level: 'URGENT',
        reasoning: 'Your symptoms suggest an emergency situation. Please seek immediate medical attention.',
        estimated_duration: 'Emergency'
      };
    }
    // Cardiac symptoms
    else if (symptomsLower.includes('chest') || symptomsLower.includes('heart') || 
             symptomsLower.includes('palpitations')) {
      recommendation = {
        recommended_specialty: 'Cardiology',
        recommended_doctor: 'Dr. Rohit Verma',
        urgency_level: 'HIGH',
        reasoning: 'Your symptoms suggest a cardiac issue. Cardiology consultation is recommended.',
        estimated_duration: '45 minutes'
      };
    }
    // Neurological symptoms
    else if (symptomsLower.includes('headache') || symptomsLower.includes('dizziness') || 
             symptomsLower.includes('numbness')) {
      recommendation = {
        recommended_specialty: 'Neurology',
        recommended_doctor: 'Dr. Arjun Mehta',
        urgency_level: 'MEDIUM',
        reasoning: 'Your symptoms suggest a neurological issue. Neurology consultation is recommended.',
        estimated_duration: '30 minutes'
      };
    }

    // Get available doctors for the recommended specialty
    const [doctors] = await pool.execute(
      'SELECT * FROM doctors WHERE specialty = ?',
      [recommendation.recommended_specialty]
    );

    res.json({
      success: true,
      recommendation,
      available_doctors: doctors.map(d => ({ ...d, rating: (4.2 + (Math.random() * 0.7)).toFixed(1) }))
    });

  } catch (error) {
    console.error('AI recommendation error:', error);
    res.status(500).json({ error: 'Failed to get AI recommendation: ' + error.message });
  }
});

// Book appointment
router.post('/book', async (req, res) => {
  try {
    const userId = req.userId || 1; // Fallback for test mode
    const {
      doctor_id,
      slot_at,
      symptoms,
      notes,
      urgency = 'routine'
    } = req.body;

    if (!doctor_id || !slot_at) {
      return res.status(400).json({ error: 'Doctor ID and appointment time are required' });
    }

    // Generate unique token ID
    const tokenId = 'MED-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();

    // Get doctor details
    const [doctor] = await pool.execute(
      'SELECT * FROM doctors WHERE id = ?',
      [doctor_id]
    );

    if (!doctor.length) {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    // Insert appointment
    const [result] = await pool.execute(`
      INSERT INTO appointments (
        user_id, doctor_id, token_id, slot_at, notes,
        ai_recommended_specialty, ai_recommended_doctor, ai_urgency_level,
        ai_reasoning, ai_estimated_duration
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      userId,
      doctor_id,
      tokenId,
      slot_at,
      notes || null,
      doctor[0].specialty,
      doctor[0].name,
      urgency.toUpperCase(),
      notes || 'Patient booking',
      '30 minutes'
    ]);

    res.json({
      success: true,
      appointment_id: result.insertId,
      token_id: tokenId,
      doctor: doctor[0],
      appointment_time: slot_at,
      message: 'Appointment booked successfully'
    });

  } catch (error) {
    console.error('Booking error:', error);
    res.status(500).json({ error: 'Failed to book appointment' });
  }
});

// Emergency booking (without authentication for immediate access)
router.post('/emergency-book', async (req, res) => {
  try {
    const {
      symptoms,
      urgency = 'urgent'
    } = req.body;

    if (!symptoms || !symptoms.trim()) {
      return res.status(400).json({ error: 'Symptoms are required for emergency booking' });
    }

    // Find first available doctor (general medicine for emergencies)
    const [doctors] = await pool.execute(
      'SELECT * FROM doctors WHERE specialty = ? LIMIT 1',
      ['General Medicine']
    );

    if (!doctors.length) {
      return res.status(404).json({ error: 'No emergency doctors available' });
    }

    const doctor = doctors[0];

    // Generate emergency token ID
    const tokenId = 'EMERGENCY-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();

    // Book for earliest available slot (today at 9 AM)
    const today = new Date();
    const slotTime = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 9, 0, 0);

    // Insert emergency appointment
    const [result] = await pool.execute(`
      INSERT INTO appointments (
        user_id, doctor_id, token_id, slot_at, notes,
        ai_recommended_specialty, ai_recommended_doctor, ai_urgency_level,
        ai_reasoning, ai_estimated_duration
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      1, // Default user ID for emergency bookings
      doctor.id,
      tokenId,
      slotTime.toISOString(),
      'EMERGENCY BOOKING - Immediate attention required: ' + symptoms,
      'Emergency Medicine',
      doctor.name,
      'URGENT',
      'Emergency symptoms detected. Immediate medical attention required.',
      'Emergency'
    ]);

    res.json({
      success: true,
      appointment_id: result.insertId,
      token_id: tokenId,
      doctor: doctor,
      appointment_time: slotTime.toISOString(),
      message: 'Emergency appointment booked successfully - Please proceed to hospital immediately'
    });

  } catch (error) {
    console.error('Emergency booking error:', error);
    res.status(500).json({ error: 'Failed to book emergency appointment' });
  }
});

// Get available doctors - no auth required for testing
router.get('/doctors', async (req, res) => {
  try {
    const [doctors] = await pool.execute('SELECT * FROM doctors ORDER BY name');
    
    console.log(`Found ${doctors.length} doctors in database`);
    res.json({ success: true, doctors: doctors.map(d => ({ ...d, rating: (4.2 + (Math.random() * 0.7)).toFixed(1) })) });
  } catch (error) {
    console.error('Get doctors error:', error);
    res.status(500).json({ error: 'Failed to get doctors' });
  }
});

// Get available time slots for a doctor - no auth required for testing
router.get('/slots/:doctorId', async (req, res) => {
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



module.exports = router;
