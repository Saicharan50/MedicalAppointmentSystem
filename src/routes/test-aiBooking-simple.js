const express = require('express');

const router = express.Router();

// Simple test endpoint
router.get('/test', (req, res) => {
  res.json({ message: 'aiBooking route is working!' });
});

module.exports = router;
