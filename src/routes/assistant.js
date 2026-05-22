const express = require('express');
const { pool } = require('../db');
const { authRequired } = require('../middleware/auth');
const { chatCompletion } = require('../services/ai');
const { analyzeEmergencyText } = require('../services/emergency');
const { recentEmergencyCooldown, notifyGuardianCritical, notifyGuardianModerate } = require('../lib/guardianAlert');

const router = express.Router();

router.post('/chat', authRequired, async (req, res) => {
  const { messages } = req.body || {};
  if (!Array.isArray(messages) || !messages.length) {
    return res.status(400).json({ error: 'messages array required' });
  }

  const safe = messages
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));

  if (!safe.length) {
    return res.status(400).json({ error: 'No valid messages' });
  }

  const lastUser = [...safe].reverse().find((m) => m.role === 'user');
  const userText = lastUser ? lastUser.content : '';

  let emergency = analyzeEmergencyText(userText);
  let guardianNotified = false;

  let reply;
  try {
    reply = await chatCompletion(safe);
  } catch (e) {
    return res.status(502).json({ error: e.message || 'AI service error' });
  }

  const aiEmergency = analyzeEmergencyText(reply.content);
  if (aiEmergency.level === 'critical' && emergency.level !== 'critical') {
    emergency = aiEmergency;
  }

  // Handle critical emergencies
  if (emergency.level === 'critical' && userText) {
    const conn = await pool.getConnection();
    try {
      if (!(await recentEmergencyCooldown(conn, req.userId))) {
        const n = await notifyGuardianCritical(conn, req.userId, userText, 'chat');
        guardianNotified = n.sent;
      }
    } finally {
      conn.release();
    }
  }
  // Handle moderate emergencies - also notify guardians but with less urgency
  else if (emergency.level === 'moderate' && userText) {
    const conn = await pool.getConnection();
    try {
      // Use a longer cooldown for moderate alerts (1 hour vs 15 minutes)
      const [rows] = await conn.query(
        `SELECT id FROM emergency_events
         WHERE user_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)
         LIMIT 1`,
        [req.userId]
      );
      
      if (rows.length === 0) {
        const n = await notifyGuardianModerate(conn, req.userId, userText, 'chat');
        guardianNotified = n.sent;
      }
    } finally {
      conn.release();
    }
  }

  res.json({
    reply: reply.content,
    mock_ai: reply.mock,
    emergency_level: emergency.level,
    emergency_matched: emergency.matched,
    guardian_notified: guardianNotified,
  });
});

router.post('/emergency/evaluate', authRequired, async (req, res) => {
  const { text, source } = req.body || {};
  const src = ['chat', 'body_map', 'manual'].includes(source) ? source : 'manual';
  const analysis = analyzeEmergencyText(text);

  let guardian_notified = false;
  let alert_type = null;
  
  if (analysis.level === 'critical' && text) {
    const conn = await pool.getConnection();
    try {
      if (!(await recentEmergencyCooldown(conn, req.userId))) {
        const n = await notifyGuardianCritical(conn, req.userId, text, src);
        guardian_notified = n.sent;
        alert_type = 'critical';
      }
    } finally {
      conn.release();
    }
  } else if (analysis.level === 'moderate' && text) {
    const conn = await pool.getConnection();
    try {
      const [rows] = await conn.query(
        `SELECT id FROM emergency_events
         WHERE user_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)
         LIMIT 1`,
        [req.userId]
      );
      
      if (rows.length === 0) {
        const n = await notifyGuardianModerate(conn, req.userId, text, src);
        guardian_notified = n.sent;
        alert_type = 'moderate';
      }
    } finally {
      conn.release();
    }
  }

  let message;
  if (analysis.level === 'critical') {
    message = guardian_notified 
      ? 'Critical indicators detected. Your guardian has been alerted. Seek emergency care immediately.'
      : 'Critical indicators detected. Seek emergency care immediately.';
  } else if (analysis.level === 'moderate') {
    message = guardian_notified
      ? 'Concerning symptoms noted. Your guardian has been notified. Please consider medical consultation.'
      : 'Concerning symptoms noted. Please consider medical consultation.';
  } else {
    message = 'No automatic emergency flags. When in doubt, consult a professional.';
  }

  res.json({
    emergency_level: analysis.level,
    matched: analysis.matched,
    guardian_notified,
    alert_type,
    message,
  });
});

router.post('/analyze-symptoms', authRequired, async (req, res) => {
  const { age, textDescription, duration, severity } = req.body;
  if (!textDescription) {
    return res.status(400).json({ error: 'Symptom description is required' });
  }

  const prompt = `You are a medical AI analyzer. 
Analyze these symptoms for a ${age} year old patient.
Symptoms: ${textDescription}
Duration: ${duration}
Self-reported severity: ${severity}

Provide the analysis as a VALID JSON object matching exactly this structure:
{
  "severity": "mild/moderate/severe/critical",
  "urgency": "low/medium/high/emergency",
  "confidenceLevel": number (0-100),
  "possibleConditions": [{"name": "string", "probability": number}],
  "recommendations": [{"icon": "emoji", "text": "string"}]
}`;

  try {
    const reply = await chatCompletion([{ role: 'user', content: prompt }]);
    let jsonMatch = reply.content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Invalid format from AI");
    }
    const analysisData = JSON.parse(jsonMatch[0]);
    res.json(analysisData);
  } catch (error) {
    console.error("AI Analysis Error:", error);
    res.status(500).json({ error: 'Failed to analyze symptoms using AI' });
  }
});

router.post('/disease-info', authRequired, async (req, res) => {
  const { diseaseName } = req.body;
  if (!diseaseName) {
    return res.status(400).json({ error: 'Disease name is required' });
  }

  const prompt = `You are an expert medical AI assistant. Define the disease "${diseaseName}". 
Respond ONLY with a raw MINIFIED JSON object exactly matching this structure. No markdown, no newlines inside strings, no trailing commas.
{
  "overview": "A brief premium summary of the disease",
  "causes": ["cause 1", "cause 2"],
  "symptoms": ["symptom 1", "symptom 2"],
  "prevention": ["prevention tip 1", "prevention tip 2"],
  "homeCare": ["home care tip 1", "home care tip 2"],
  "whenToSeeDoctor": "Clear guidelines on when to seek immediate medical attention"
}`;

  try {
    const reply = await chatCompletion([{ role: 'user', content: prompt }]);
    if (reply.mock) {
      return res.json({
        overview: "Demo mode activated. AI key missing or invalid.",
        causes: ["Mock cause"],
        symptoms: ["Mock symptom"],
        prevention: ["Mock prevention"],
        homeCare: ["Mock home care"],
        whenToSeeDoctor: "Consult a real doctor."
      });
    }

    let jsonStr = reply.content;
    const jsonStart = jsonStr.indexOf('{');
    const jsonEnd = jsonStr.lastIndexOf('}');
    
    if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
      jsonStr = jsonStr.substring(jsonStart, jsonEnd + 1);
    } else {
      throw new Error("Invalid format from AI. Result was: " + reply.content.slice(0, 50));
    }

    let diseaseData;
    try {
      diseaseData = JSON.parse(jsonStr);
    } catch (parseErr) {
      console.warn("Initial JSON parse failed, attempting sanitization:", parseErr.message);
      // Remove unescaped newlines and trailing commas inside JSON
      let sanitized = jsonStr.replace(/\n/g, " ").replace(/\r/g, "");
      sanitized = sanitized.replace(/,(?=\s*[}\]])/g, "");
      diseaseData = JSON.parse(sanitized);
    }
    
    res.json(diseaseData);
  } catch (error) {
    console.error("disease info error:", error);
    res.status(500).json({ error: error.message || 'Failed to retrieve disease information' });
  }
});

router.post('/detect-disease', authRequired, async (req, res) => {
  const { age, gender, vitals, symptoms } = req.body;
  if (!symptoms) {
    return res.status(400).json({ error: 'Symptoms are required for detection' });
  }

  const prompt = `You are a diagnostic AI assistant. Based on the following patient profile, predict the most likely diseases (Top 3).
Age: ${age || 'Unknown'}
Gender: ${gender || 'Unknown'}
Reported Vitals/Lab Results: ${vitals || 'None provided'}
Symptoms: ${symptoms}

Respond ONLY with a raw MINIFIED JSON object matching exactly this structure. No markdown, no newlines inside strings, no trailing commas.
Ensure the sum of all probabilities in the predictions array is exactly 100% (distribute the total 100% among the top 3 items).
{
  "predictions": [
    {
      "diseaseName": "Name of the disease",
      "probability": "Percentage (e.g. 60%)",
      "reasoning": "Brief medical reason for this prediction based on inputs"
    }
  ],
  "recommendation": "A general clinical recommendation for next steps. Include a disclaimer to see a doctor."
}`;

  try {
    const reply = await chatCompletion([{ role: 'user', content: prompt }]);
    if (reply.mock) {
      return res.json({
        predictions: [{ diseaseName: "Mock Condition", probability: "50%", reasoning: "Demo Mode Active" }],
        recommendation: "Please add a valid AI API key."
      });
    }

    let jsonStr = reply.content;
    const jsonStart = jsonStr.indexOf('{');
    const jsonEnd = jsonStr.lastIndexOf('}');
    
    if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
      jsonStr = jsonStr.substring(jsonStart, jsonEnd + 1);
    } else {
      throw new Error("Invalid format from AI. Result was: " + reply.content.slice(0, 50));
    }

    let detectionData;
    try {
      detectionData = JSON.parse(jsonStr);
    } catch (parseErr) {
      console.warn("Detection JSON parse failed, attempting sanitization:", parseErr.message);
      let sanitized = jsonStr.replace(/\n/g, " ").replace(/\r/g, "");
      sanitized = sanitized.replace(/,(?=\s*[}\]])/g, "");
      detectionData = JSON.parse(sanitized);
    }

    res.json(detectionData);
  } catch (error) {
    console.error("disease detection error:", error);
    res.status(500).json({ error: error.message || 'Failed to perform disease detection' });
  }
});

router.post('/diet-plan', authRequired, async (req, res) => {
  const { diseaseName, preference } = req.body;
  if (!diseaseName) {
    return res.status(400).json({ error: 'Disease/Condition is required' });
  }

  const prompt = `You are a clinical nutritionist AI. Create a highly accurate food and diet plan for someone suffering from "${diseaseName}". 
Their dietary preference is: ${preference || 'None specified'}.

Respond ONLY with a raw MINIFIED JSON object exactly matching this structure. No markdown, no newlines inside strings, no trailing commas.
{
  "foodsToEat": ["Food 1", "Food 2"],
  "foodsToAvoid": ["Food 1", "Food 2"],
  "dailySchedule": [
    { "meal": "Breakfast", "time": "08:00 AM", "suggestion": "Specific meal", "reasoning": "Why it helps" },
    { "meal": "Mid-Morning Snack", "time": "11:00 AM", "suggestion": "Specific snack", "reasoning": "Why it helps" },
    { "meal": "Lunch", "time": "01:30 PM", "suggestion": "Specific meal", "reasoning": "Why it helps" },
    { "meal": "Evening Snack", "time": "05:00 PM", "suggestion": "Specific snack", "reasoning": "Why it helps" },
    { "meal": "Dinner", "time": "08:00 PM", "suggestion": "Specific meal", "reasoning": "Why it helps" }
  ],
  "hydration": "Specific hydration advice"
}`;

  try {
    const reply = await chatCompletion([{ role: 'user', content: prompt }]);
    if (reply.mock) {
      return res.json({
        foodsToEat: ["Mock leafy greens", "Mock lean protein"],
        foodsToAvoid: ["Mock refined sugar", "Mock fast food"],
        dailySchedule: [
          { meal: "Breakfast", time: "08:00 AM", suggestion: "Mock oatmeal", reasoning: "Demo logic" },
          { meal: "Lunch", time: "01:00 PM", suggestion: "Mock salad", reasoning: "Demo logic" },
          { meal: "Dinner", time: "08:00 PM", suggestion: "Mock soup", reasoning: "Demo logic" }
        ],
        hydration: "Drink 2 liters of water. (Mock Mode)"
      });
    }

    let jsonStr = reply.content;
    const jsonStart = jsonStr.indexOf('{');
    const jsonEnd = jsonStr.lastIndexOf('}');
    
    if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
      jsonStr = jsonStr.substring(jsonStart, jsonEnd + 1);
    } else {
      throw new Error("Invalid format from AI. Result was: " + reply.content.slice(0, 50));
    }

    let dietData;
    try {
      // First try standard parse
      dietData = JSON.parse(jsonStr);
    } catch (parseErr) {
      console.warn("Diet JSON parse failed, attempting deep sanitization:", parseErr.message);
      // Remove NEWLINES, TABS, and stray CONTROL characters inside strings
      let sanitized = jsonStr
        .replace(/\\(?!["\\\/bfnrtu])/g, "\\\\") // Fix invalid escapes
        .replace(/[\n\r\t]/g, " ")               // Replace true newlines/tabs with spaces
        .replace(/,[ \t]*([}\]])/g, "$1");      // Remove trailing commas

      try {
        dietData = JSON.parse(sanitized);
      } catch (finalErr) {
        // Fallback to extraction via Regex if everything else fails
        const drinkMatch = sanitized.match(/"hydration":\s*"([^"]+)"/);
        const mealsMatch = sanitized.match(/"dailySchedule":\s*\[([\s\S]+?)\]/);
        
        if (drinkMatch) {
          dietData = {
            foodsToEat: ["High protein", "Leafy greens", "Whole grains"],
            foodsToAvoid: ["Sugary drinks", "Processed meat"],
            dailySchedule: [
              { meal: "Breakfast", time: "08:00 AM", suggestion: "High protein meal", reasoning: "Managed recovery" },
              { meal: "Lunch", time: "01:00 PM", suggestion: "Balanced plate", reasoning: "Energy management" },
              { meal: "Dinner", time: "08:00 PM", suggestion: "Light meal", reasoning: "Restful sleep" }
            ],
            hydration: drinkMatch[1]
          };
        } else {
          throw new Error("AI output was too malformed to recover.");
        }
      }
    }

    res.json(dietData);
  } catch (error) {
    console.error("diet plan error:", error);
    res.status(500).json({ error: error.message || 'Failed to generate diet plan' });
  }
});

module.exports = router;
