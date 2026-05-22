const express = require('express');
const { chatCompletion } = require('../services/ai');

const router = express.Router();

// Debug endpoint for AI
router.post('/debug', async (req, res) => {
  try {
    console.log('AI Debug - Testing AI service...');
    console.log('API Key:', process.env.OPENAI_API_KEY ? 'SET' : 'NOT SET');
    console.log('Base URL:', process.env.OPENAI_BASE_URL);
    console.log('Model:', process.env.OPENAI_MODEL);
    
    const response = await chatCompletion([
      { role: 'user', content: 'Hello, this is a test' }
    ]);
    
    console.log('AI Response:', response);
    
    res.json({
      success: true,
      response,
      config: {
        apiKeySet: !!process.env.OPENAI_API_KEY,
        baseUrl: process.env.OPENAI_BASE_URL,
        model: process.env.OPENAI_MODEL
      }
    });
  } catch (error) {
    console.error('AI Debug Error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      config: {
        apiKeySet: !!process.env.OPENAI_API_KEY,
        baseUrl: process.env.OPENAI_BASE_URL,
        model: process.env.OPENAI_MODEL
      }
    });
  }
});

router.get('/db-check', async (req, res) => {
  const { pool } = require('../db');
  try {
     const [users] = await pool.query('SELECT id, full_name, height_cm, weight_kg FROM users');
     res.json({ success: true, userCount: users.length, users });
  } catch (err) {
     res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
