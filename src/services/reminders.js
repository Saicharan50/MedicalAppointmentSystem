const cron = require('node-cron');
const { pool } = require('../db');
const { sendSms } = require('./sms');

function startReminderJob() {
  console.log('[reminders] Starting background assistant services...');
  
  // Basic hourly job
  cron.schedule('0 * * * *', async () => {
    try {
      const conn = await pool.getConnection();
      try {
        await processReminders(conn);
      } catch (innerErr) {
        console.warn('[background-worker] Reminder processing failed:', innerErr.message);
      } finally {
        conn.release();
      }
    } catch (err) {
      console.error('[background-worker] Service connection error');
    }
  });

  console.log('[reminders] Background services online.');
}

async function processReminders(conn) {
  if (!conn) return;
  // Appointment reminders
  const [rows] = await conn.query(
    `SELECT a.id, a.slot_at, u.phone, u.full_name, d.name AS doctor_name, d.specialty
     FROM appointments a
     JOIN users u ON u.id = a.user_id
     JOIN doctors d ON d.id = a.doctor_id
     WHERE a.status = 'scheduled'
       AND a.reminder_sent = 0
       AND a.slot_at > NOW()
       AND a.slot_at <= DATE_ADD(NOW(), INTERVAL 24 HOUR)`
  );

  for (const row of rows) {
    const when = new Date(row.slot_at).toLocaleString();
    const body = `Hi ${row.full_name}, reminder: appt w/ ${row.doctor_name} on ${when}. — Medical AI`;
    const r = await sendSms(row.phone, body);
    if (r.ok) await conn.query('UPDATE appointments SET reminder_sent = 1 WHERE id = ?', [row.id]);
  }
}

module.exports = { startReminderJob };
