const { pool } = require('./src/db');

async function check() {
  try {
    const [rows] = await pool.query('SELECT status, COUNT(*) as count FROM appointments GROUP BY status');
    console.log('--- Appointments Summary ---');
    console.table(rows);
    
    const [all] = await pool.query('SELECT a.*, d.name as doctor_name, u.full_name as patient_name FROM appointments a JOIN doctors d ON a.doctor_id = d.id JOIN users u ON a.user_id = u.id');
    console.log('\n--- All Appointments ---');
    console.table(all.map(a => ({
        id: a.id,
        patient: a.patient_name,
        doctor: a.doctor_name,
        slot: a.slot_at,
        status: a.status
    })));
  } catch (e) {
    console.error(e);
  }
  process.exit(0);
}
check();
