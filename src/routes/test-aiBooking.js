const express = require('express');
const { pool } = require('../db');
const AppointmentRecommender = require('../services/appointmentAI');

const router = express.Router();
const aiRecommender = new AppointmentRecommender();

// Test endpoint without authentication
router.post('/test-recommend', async (req, res) => {
  try {
    const { symptoms, urgency = 'routine' } = req.body;

    // Get patient data including conditions and recent tracking
    const [conditions] = await pool.execute(
      'SELECT * FROM medical_conditions WHERE user_id = ? AND is_active = TRUE',
      [1] // Using user ID 1 for testing
    );

    const [recentTracking] = await pool.execute(
      'SELECT * FROM health_tracking WHERE user_id = ? ORDER BY created_at DESC LIMIT 5',
      [1] // Using user ID 1 for testing
    );

    const [userProfile] = await pool.execute(
      'SELECT age FROM users WHERE id = ?',
      [1] // Using user ID 1 for testing
    );

    const patientData = {
      age: userProfile[0]?.age || 30,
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
    res.status(500).json({ error: 'Failed to get AI recommendation: ' + error.message });
  }
});

module.exports = router;
