const express = require('express');
const { pool } = require('../db');
const { authRequired } = require('../middleware/auth');
const { sendSms } = require('../services/sms');
const router = express.Router();

router.use(authRequired);

// Health dashboard - routes for today's medications, treatment progress, and stats


// Get today's medications for a user
router.get('/today-medications', async (req, res) => {
  try {
    const userId = req.userId;
    const today = new Date().toISOString().split('T')[0];
    
    // Get active prescriptions with medicines
    const [medications] = await pool.query(`
      SELECT p.id, p.prescription_date, p.diagnosis, p.medicines, p.instructions,
             d.name as doctor_name, mc.condition_name
      FROM prescriptions p
      JOIN doctors d ON p.doctor_id = d.id
      JOIN medical_conditions mc ON p.user_id = mc.user_id AND mc.is_active = TRUE
      WHERE p.user_id = ? AND p.is_active = TRUE
      ORDER BY p.prescription_date DESC
    `, [userId]);
    
    // Generate today's medication schedule from prescriptions
    const todayMeds = [];
    medications.forEach(prescription => {
      const medicines = JSON.parse(prescription.medicines);
      medicines.forEach((med, index) => {
        // Schedule multiple doses per day based on frequency
        const times = getMedicationTimes(med.frequency);
        times.forEach(time => {
          todayMeds.push({
            id: `${prescription.id}-${index}-${time}`,
            name: med.name,
            dosage: med.dosage,
            frequency: med.frequency,
            duration: med.duration,
            time: time,
            condition: prescription.condition_name,
            doctor: prescription.doctor_name,
            prescription_id: prescription.id,
            taken: false // This would be checked against medication adherence table
          });
        });
      });
    });
    
    res.json(todayMeds);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get treatment progress for long-term conditions
router.get('/treatment-progress', async (req, res) => {
  try {
    const userId = req.userId;
    
    // Get long-term conditions (like TB treatment)
    const [conditions] = await pool.query(`
      SELECT mc.condition_name, mc.diagnosis_date, mc.severity,
             COUNT(ht.id) as days_with_tracking,
             MIN(ht.created_at) as first_tracking_date
      FROM medical_conditions mc
      LEFT JOIN health_tracking ht ON mc.id = ht.condition_id AND ht.tracking_type = 'medication'
      WHERE mc.user_id = ? AND mc.is_active = TRUE
      GROUP BY mc.id, mc.condition_name, mc.diagnosis_date, mc.severity
    `, [userId]);
    
    const progress = conditions.map(condition => {
      const diagnosisDate = new Date(condition.diagnosis_date);
      const today = new Date();
      const totalDays = Math.floor((today - diagnosisDate) / (1000 * 60 * 60 * 24));
      const daysCompleted = condition.days_with_tracking || 0;
      
      // For TB treatment, assume 60 days
      const treatmentDays = condition.condition_name.toLowerCase().includes('tuberculosis') || 
                          condition.condition_name.toLowerCase().includes('tb') ? 60 : totalDays;
      
      return {
        condition: condition.condition_name,
        medication: getPrimaryMedication(condition.condition_name),
        total_days: treatmentDays,
        days_completed: Math.min(daysCompleted, treatmentDays),
        start_date: diagnosisDate.toISOString().split('T')[0],
        end_date: new Date(diagnosisDate.getTime() + treatmentDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        severity: condition.severity
      };
    });
    
    res.json(progress);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get adherence statistics
router.get('/adherence-stats', async (req, res) => {
  try {
    const userId = req.userId;
    const today = new Date();
    
    // Calculate adherence for different periods
    const periods = {
      week: 7,
      month: 30,
      total: 365
    };
    
    const stats = {};
    
    for (const [period, days] of Object.entries(periods)) {
      const startDate = new Date(today.getTime() - days * 24 * 60 * 60 * 1000);
      
      // Count expected doses and taken doses
      const [adherence] = await pool.query(`
        SELECT 
          COUNT(*) as total_expected,
          SUM(CASE WHEN ht.medication_adherence = 'taken' THEN 1 ELSE 0 END) as total_taken
        FROM health_tracking ht
        WHERE ht.user_id = ? AND ht.tracking_type = 'medication'
        AND ht.created_at >= ?
      `, [userId, startDate.toISOString().split('T')[0]]);
      
      const adherenceRate = adherence[0].total_expected > 0 
        ? Math.round((adherence[0].total_taken / adherence[0].total_expected) * 100)
        : 0;
      
      stats[period] = adherenceRate;
    }
    
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mark medication as taken
router.post('/mark-medication-taken', async (req, res) => {
  try {
    const userId = req.userId;
    const { medicationId } = req.body;
    
    // Parse medicationId to get prescription_id and medicine_index
    const [prescriptionId, medicineIndex] = medicationId.split('-').map(Number);
    
    // Get prescription details
    const [prescription] = await pool.query(`
      SELECT * FROM prescriptions WHERE id = ? AND user_id = ?
    `, [prescriptionId, userId]);
    
    if (prescription.length === 0) {
      return res.status(404).json({ error: 'Prescription not found' });
    }
    
    const medicines = JSON.parse(prescription[0].medicines);
    const medicine = medicines[medicineIndex];
    
    // Record medication adherence
    await pool.query(`
      INSERT INTO health_tracking (
        condition_id, user_id, tracking_type, medication_adherence, notes
      ) VALUES (?, ?, ?, ?, ?)
    `, [
      prescription[0].user_id, // This should be condition_id, but using user_id for now
      userId,
      'medication',
      'taken',
      `Medicine taken: ${medicine.name} - ${medicine.dosage}`
    ]);
    
    // Check if this is a critical medication (TB treatment) and send SMS if needed
    if (medicine.name.toLowerCase().includes('isoniazid') || 
        medicine.name.toLowerCase().includes('rifampin') ||
        medicine.name.toLowerCase().includes('tb')) {
      
      // Get user's guardian info
      const [user] = await pool.query(`
        SELECT guardian_phone, guardian_name FROM users WHERE id = ?
      `, [userId]);
      
      if (user[0] && user[0].guardian_phone) {
        await sendSms(user[0].guardian_phone, 
          `🏥 Medication Update: Patient took TB medication (${medicine.name}) at ${new Date().toLocaleTimeString()}. Treatment continuing as prescribed.`
        );
      }
    }
    
    res.json({ success: true, message: 'Medication marked as taken' });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mark all medications as taken
router.post('/mark-all-medications-taken', async (req, res) => {
  try {
    const userId = req.userId;
    
    // Get today's medications
    const todayResponse = await fetch(`http://localhost:3001/api/health/today-medications`, {
      headers: { 'Authorization': req.headers.authorization }
    });
    const todayMeds = await todayResponse.json();
    
    // Mark each as taken
    for (const med of todayMeds) {
      await pool.query(`
        INSERT INTO health_tracking (
          condition_id, user_id, tracking_type, medication_adherence, notes
        ) VALUES (?, ?, ?, ?, ?)
      `, [
        userId, // This should be condition_id
        userId,
        'medication',
        'taken',
        `Medicine taken: ${med.name} - ${med.dosage} (batch update)`
      ]);
    }
    
    res.json({ success: true, message: 'All medications marked as taken' });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Report missed dose
router.post('/report-missed-dose', async (req, res) => {
  try {
    const userId = req.userId;
    const { reason } = req.body;
    
    // Record missed dose
    await pool.query(`
      INSERT INTO health_tracking (
        condition_id, user_id, tracking_type, medication_adherence, notes, requires_follow_up
      ) VALUES (?, ?, ?, ?, ?, ?)
    `, [
      userId, // This should be condition_id
      userId,
      'medication',
      'skipped',
      `Missed dose: ${reason || 'No reason provided'}`,
      true // Flag for follow-up
    ]);
    
    // Get user's guardian info for critical alert
    const [user] = await pool.query(`
      SELECT guardian_phone, guardian_name FROM users WHERE id = ?
    `, [userId]);
    
    if (user[0] && user[0].guardian_phone) {
      await sendSms(user[0].guardian_phone, 
        `⚠️ CRITICAL: Patient missed TB medication dose! ${reason ? `Reason: ${reason}` : ''} Please follow up immediately.`
      );
    }
    
    res.json({ success: true, message: 'Missed dose reported' });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Helper function to get medication times based on frequency
function getMedicationTimes(frequency) {
  const times = [];
  
  if (frequency.includes('once daily') || frequency.includes('daily')) {
    times.push('08:00');
  } else if (frequency.includes('twice daily') || frequency.includes('bid')) {
    times.push('08:00', '20:00');
  } else if (frequency.includes('three times') || frequency.includes('tid')) {
    times.push('08:00', '14:00', '20:00');
  } else if (frequency.includes('four times') || frequency.includes('qid')) {
    times.push('06:00', '12:00', '18:00', '22:00');
  } else {
    // Default to twice daily
    times.push('08:00', '20:00');
  }
  
  return times;
}

// Helper function to get primary medication for condition
function getPrimaryMedication(conditionName) {
  const condition = conditionName.toLowerCase();
  
  if (condition.includes('tuberculosis') || condition.includes('tb')) {
    return 'Isoniazid + Rifampin + Pyrazinamide + Ethambutol';
  } else if (condition.includes('diabetes')) {
    return 'Metformin';
  } else if (condition.includes('hypertension')) {
    return 'Amlodipine';
  } else {
    return 'Prescribed Medication';
  }
}

// Get all medical conditions for a user
router.get('/conditions', async (req, res) => {
  try {
    const userId = req.userId;
    const [conditions] = await pool.query(`
      SELECT mc.*, d.name as doctor_name, d.specialty
      FROM medical_conditions mc
      JOIN doctors d ON mc.doctor_id = d.id
      WHERE mc.user_id = ? AND mc.is_active = TRUE
      ORDER BY mc.diagnosis_date DESC
    `, [userId]);
    res.json(conditions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get health tracking for a specific condition
router.get('/tracking/:conditionId', async (req, res) => {
  try {
    const userId = req.userId;
    const conditionId = req.params.conditionId;
    
    const [tracking] = await pool.query(`
      SELECT * FROM health_tracking
      WHERE condition_id = ? AND user_id = ?
      ORDER BY created_at DESC
      LIMIT 50
    `, [conditionId, userId]);
    
    res.json(tracking);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add new health tracking entry
router.post('/tracking', async (req, res) => {
  try {
    const userId = req.userId;
    const {
      condition_id,
      tracking_type = 'general',
      severity_score,
      temperature,
      blood_pressure,
      heart_rate,
      weight,
      medication_adherence,
      notes,
      requires_follow_up = false
    } = req.body;

    const [result] = await pool.query(`
      INSERT INTO health_tracking (
        condition_id, user_id, tracking_type, severity_score,
        temperature, blood_pressure, heart_rate, weight,
        medication_adherence, notes, requires_follow_up
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      condition_id, userId, tracking_type, severity_score,
      temperature, blood_pressure, heart_rate, weight,
      medication_adherence, notes, requires_follow_up
    ]);

    res.json({ id: result.insertId, message: 'Health tracking entry added' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get conditions requiring follow-up
router.get('/followups', async (req, res) => {
  try {
    const userId = req.userId;
    const [followups] = await pool.query(`
      SELECT ht.*, mc.condition_name, mc.severity, d.name as doctor_name
      FROM health_tracking ht
      JOIN medical_conditions mc ON ht.condition_id = mc.id
      JOIN doctors d ON mc.doctor_id = d.id
      WHERE ht.user_id = ? AND ht.requires_follow_up = TRUE AND ht.follow_up_completed = FALSE
      ORDER BY ht.created_at DESC
    `, [userId]);
    
    res.json(followups);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mark follow-up as completed
router.put('/followups/:trackingId/complete', async (req, res) => {
  try {
    const userId = req.userId;
    const trackingId = req.params.trackingId;
    
    await pool.query(`
      UPDATE health_tracking 
      SET follow_up_completed = TRUE 
      WHERE id = ? AND user_id = ?
    `, [trackingId, userId]);
    
    res.json({ message: 'Follow-up marked as completed' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get health summary dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const userId = req.userId;
    
    // Active conditions count
    const [conditionCount] = await pool.query(
      'SELECT COUNT(*) as count FROM medical_conditions WHERE user_id = ? AND is_active = TRUE',
      [userId]
    );
    
    // Recent tracking entries
    const [recentTracking] = await pool.query(`
      SELECT ht.*, mc.condition_name
      FROM health_tracking ht
      JOIN medical_conditions mc ON ht.condition_id = mc.id
      WHERE ht.user_id = ?
      ORDER BY ht.created_at DESC
      LIMIT 5
    `, [userId]);
    
    // Pending follow-ups
    const [pendingFollowups] = await pool.query(
      'SELECT COUNT(*) as count FROM health_tracking WHERE user_id = ? AND requires_follow_up = TRUE AND follow_up_completed = FALSE',
      [userId]
    );
    
    res.json({
      activeConditions: conditionCount[0].count,
      recentTracking,
      pendingFollowups: pendingFollowups[0].count
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
