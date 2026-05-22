const path = require('path');
const express = require('express');
const cors = require('cors');
const config = require('./config');
const { pool } = require('./db');
const { formatDbError } = require('./dbError');
const api = require('./routes/api');
const { startReminderJob } = require('./services/reminders');

const app = express();

process.on('unhandledRejection', (reason, promise) => {
  console.error('[FATAL] Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[FATAL] Uncaught Exception:', err);
});

app.use(cors());
app.use(express.json());

app.use('/api', api);
app.use(express.static(path.join(__dirname, '..', 'public')));

async function runMigrations() {
  console.log('[db] Verifying schema...');
  const cols = [
    'role VARCHAR(20) DEFAULT "user"', 'address TEXT', 'blood_group VARCHAR(10)', 'medical_conditions TEXT', 
    'allergies TEXT', 'guardian_name VARCHAR(255)', 'guardian_phone VARCHAR(20)',
    'guardian_email VARCHAR(255)', 'guardian_relationship VARCHAR(100)',
    'age INT', 'height_cm FLOAT', 'weight_kg FLOAT'
  ];
  for (const col of cols) {
    try {
      const colName = col.split(' ')[0];
      await pool.query(`ALTER TABLE users ADD COLUMN ${col}`);
      console.log(`[db] Added missing column: ${colName}`);
    } catch (e) { /* ignore existing */ }
  }

  // Ensure appointments has reminder_sent
  try {
    await pool.query("ALTER TABLE appointments ADD COLUMN reminder_sent TINYINT(1) DEFAULT 0");
    console.log('[db] Added missing column: reminder_sent to appointments');
  } catch (e) { /* ignore */ }

  try {
    await pool.query("ALTER TABLE appointments MODIFY COLUMN status ENUM('scheduled', 'completed', 'cancelled', 'priority', 'confirmed') NOT NULL DEFAULT 'scheduled'");
  } catch (e) { /* ignore */ }

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS prescriptions (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        appointment_id INT UNSIGNED NULL,
        user_id INT UNSIGNED NOT NULL,
        doctor_id INT UNSIGNED NOT NULL,
        prescription_date DATE NOT NULL,
        diagnosis TEXT NOT NULL,
        medicines JSON NOT NULL,
        instructions TEXT NOT NULL,
        follow_up_date DATE NULL,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);
  } catch (e) { console.warn('[migration] prescriptions fail:', e.message); }

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS treatment_records (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        patient_id INT UNSIGNED NOT NULL,
        doctor_id INT UNSIGNED NOT NULL,
        appointment_id INT UNSIGNED NULL,
        visit_date DATE NOT NULL,
        diagnosis TEXT NOT NULL,
        treatment_plan TEXT NOT NULL,
        vitals JSON NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);
  } catch (e) { console.warn('[migration] treatment_records fail:', e.message); }
}

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('[db] Connected successfully.');
    await runMigrations();
    
    const port = 3001;
    app.listen(port, () => {
      console.log(`\n---------------------------------------------------------`);
      console.log(`🚀 MEDICAL AI SYSTEM ONLINE: http://localhost:${port}`);
      console.log(`📂 DOCTOR PORTAL: http://localhost:${port}/doctor.html`);
      console.log(`---------------------------------------------------------\n`);
    }).on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`[CRITICAL] Port ${port} is already in use! Please run: npx kill-port ${port}`);
        process.exit(1);
      }
    });
  } catch (err) {
    console.error('[CRITICAL STARTUP ERROR]:', err);
    process.exit(1);
  }
}

start();
