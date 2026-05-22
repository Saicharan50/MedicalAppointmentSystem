const express = require('express');
const router = express.Router();

// Test health dashboard - completely separate route
router.get('/test-dashboard', async (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        health_score: 85,
        active_medications: 3,
        upcoming_appointments: 2,
        conditions_monitored: 1,
        last_checkup: '2024-03-15',
        next_checkup: '2024-04-15'
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load health dashboard' });
  }
});

module.exports = router;
