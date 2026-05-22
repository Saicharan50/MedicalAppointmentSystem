const express = require('express');
const { pool } = require('../db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

// Simple AI recommendation without complex dependencies
router.post('/recommend', authRequired, async (req, res) => {
  try {
    const userId = req.userId;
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
    // Breathing issues
    else if (symptomsLower.includes('breath') || symptomsLower.includes('asthma') || 
             symptomsLower.includes('cough')) {
      recommendation = {
        recommended_specialty: 'Pulmonology',
        recommended_doctor: 'Dr. Sanjay Patil',
        urgency_level: 'HIGH',
        reasoning: 'Your symptoms suggest a respiratory issue. Pulmonology consultation is recommended.',
        estimated_duration: '30 minutes'
      };
    }
    // Skin issues
    else if (symptomsLower.includes('skin') || symptomsLower.includes('rash') || 
             symptomsLower.includes('allergy')) {
      recommendation = {
        recommended_specialty: 'Dermatology',
        recommended_doctor: 'Dr. Priya Nair',
        urgency_level: 'MEDIUM',
        reasoning: 'Your symptoms suggest a dermatological issue. Dermatology consultation is recommended.',
        estimated_duration: '20 minutes'
      };
    }
    // Bone/joint issues
    else if (symptomsLower.includes('pain') && (symptomsLower.includes('joint') || 
             symptomsLower.includes('bone') || symptomsLower.includes('fracture'))) {
      recommendation = {
        recommended_specialty: 'Orthopedics',
        recommended_doctor: 'Dr. Vikram Singh',
        urgency_level: 'MEDIUM',
        reasoning: 'Your symptoms suggest a musculoskeletal issue. Orthopedic consultation is recommended.',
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
      available_doctors: doctors
    });

  } catch (error) {
    console.error('AI recommendation error:', error);
    res.status(500).json({ error: 'Failed to get AI recommendation' });
  }
});

// Book appointment
router.post('/book', authRequired, async (req, res) => {
  try {
    const userId = req.userId;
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

// Get user's appointments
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

    // Generate available slots (demo)
    const targetDate = date || new Date().toISOString().split('T')[0];
    const slots = [];

    for (let hour = 9; hour <= 16; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const slotTime = new Date(`${targetDate}T${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}:00`);
        
        if (slotTime > new Date()) {
          slots.push({
            time: slotTime.toISOString(),
            available: Math.random() > 0.3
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
