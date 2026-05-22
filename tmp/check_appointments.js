const { pool } = require('./src/db');

async function checkAppointments() {
    try {
        console.log('🔍 Checking appointments...');
        const [rows] = await pool.execute(`
            SELECT a.id, a.slot_at, a.status, a.notes, 
                   u.full_name as patient_name, d.name as doctor_name
            FROM appointments a
            JOIN users u ON a.user_id = u.id
            JOIN doctors d ON a.doctor_id = d.id
        `);
        console.log('Appointments found:', rows.length);
        console.dir(rows, { depth: null });
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

checkAppointments();
