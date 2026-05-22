const express = require('express');
const { chatCompletion } = require('../services/ai');

const router = express.Router();

// Simple chat endpoint without authentication for testing
router.post('/simple-chat', async (req, res) => {
  try {
    const { messages } = req.body || {};
    if (!Array.isArray(messages) || !messages.length) {
      return res.status(400).json({ error: 'messages array required' });
    }

    const response = await chatCompletion(messages);
    
    res.json({
      reply: response.content,
      mock_ai: response.mock,
      emergency_level: 'none',
      emergency_matched: [],
      guardian_notified: false,
    });
  } catch (error) {
    console.error('Simple chat error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
