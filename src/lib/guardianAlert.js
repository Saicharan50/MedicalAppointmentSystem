const { sendSms } = require('../services/sms');

async function recentEmergencyCooldown(conn, userId) {
  const [rows] = await conn.query(
    `SELECT id FROM emergency_events
     WHERE user_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)
     LIMIT 1`,
    [userId]
  );
  return rows.length > 0;
}

async function notifyGuardianCritical(conn, userId, reason, source) {
  const [users] = await conn.query(
    'SELECT guardian_phone, guardian_name, full_name, age FROM users WHERE id = ? LIMIT 1',
    [userId]
  );
  const u = users[0];
  if (!u) return { sent: false, error: 'User not found' };

  // Enhanced emergency message with age-based priority
  let body = `🚨 MEDICAL EMERGENCY ALERT 🚨\n\n`;
  body += `Patient: ${u.full_name}`;
  
  if (u.age && u.age > 55) {
    body += ` (Age: ${u.age} - HIGH PRIORITY)`;
  }
  body += `\n`;
  
  body += `Emergency indicators detected: "${reason.slice(0, 200)}"\n\n`;
  
  if (u.age && u.age > 55) {
    body += `⚠️ SENIOR PATIENT - Requires immediate attention due to age-related risk factors\n`;
    body += `Contact emergency services immediately if patient is unresponsive or in severe distress\n\n`;
  }
  
  body += `Immediate Actions:\n`;
  body += `1. Contact patient immediately\n`;
  body += `2. If no response or severe symptoms, call emergency services\n`;
  body += `3. Monitor breathing and consciousness\n`;
  body += `4. Have medical information ready\n\n`;
  
  body += `Source: ${source}\n`;
  body += `— Medical AI System`;

  // Send to guardian
  const sms = await sendSms(u.guardian_phone, body);

  // Also send to patient if they have their own phone (for non-critical cases where they might be able to self-help)
  let patientSmsResult = null;
  if (u.age && u.age <= 55) {
    const patientMessage = `⚠️ Emergency detected: We've alerted your guardian. If you're experiencing severe symptoms, call emergency services immediately. — Medical AI System`;
    patientSmsResult = await sendSms(u.phone, patientMessage);
  }

  await conn.query(
    `INSERT INTO emergency_events (user_id, reason, source, guardian_phone, sms_status)
     VALUES (?, ?, ?, ?, ?)`,
    [
      userId,
      reason,
      source,
      u.guardian_phone,
      sms.ok ? (sms.mode === 'mock' ? 'mock_logged' : 'twilio_sent') : `failed: ${sms.error || 'unknown'}`,
    ]
  );

  // Log the emergency with enhanced details
  console.log(`[emergency-alert] ${u.age > 55 ? 'SENIOR ' : ''}Emergency triggered for ${u.full_name} (age ${u.age || 'unknown'}) from ${source}`);
  console.log(`[emergency-alert] Guardian notified: ${u.guardian_name} at ${u.guardian_phone}`);
  console.log(`[emergency-alert] Reason: "${reason.slice(0, 100)}..."`);

  return { 
    sent: sms.ok, 
    mode: sms.mode, 
    guardian: u.guardian_name,
    patient_age: u.age,
    priority_level: u.age && u.age > 55 ? 'HIGH' : 'NORMAL'
  };
}

// Additional function for moderate emergencies
async function notifyGuardianModerate(conn, userId, reason, source) {
  const [users] = await conn.query(
    'SELECT guardian_phone, guardian_name, full_name, age FROM users WHERE id = ? LIMIT 1',
    [userId]
  );
  const u = users[0];
  if (!u) return { sent: false, error: 'User not found' };

  let body = `⚠️ Health Concern Alert\n\n`;
  body += `Patient: ${u.full_name}`;
  
  if (u.age && u.age > 55) {
    body += ` (Age: ${u.age})`;
  }
  body += `\n`;
  
  body += `Concerning symptoms reported: "${reason.slice(0, 200)}"\n\n`;
  
  if (u.age && u.age > 55) {
    body += `Note: Senior patient - monitor closely and consider medical consultation\n`;
  }
  
  body += `Recommended: Check on patient and consider medical consultation if symptoms persist\n`;
  body += `— Medical AI System`;

  const sms = await sendSms(u.guardian_phone, body);

  await conn.query(
    `INSERT INTO emergency_events (user_id, reason, source, guardian_phone, sms_status)
     VALUES (?, ?, ?, ?, ?)`,
    [
      userId,
      reason,
      source,
      u.guardian_phone,
      sms.ok ? (sms.mode === 'mock' ? 'mock_logged' : 'twilio_sent') : `failed: ${sms.error || 'unknown'}`,
    ]
  );

  console.log(`[moderate-alert] Health concern alert for ${u.full_name} (age ${u.age || 'unknown'})`);

  return { 
    sent: sms.ok, 
    mode: sms.mode, 
    guardian: u.guardian_name,
    patient_age: u.age
  };
}

module.exports = { 
  recentEmergencyCooldown, 
  notifyGuardianCritical,
  notifyGuardianModerate
};
