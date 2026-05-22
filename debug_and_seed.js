const { pool } = require('./src/db');

async function debugData() {
  try {
    const [doctors] = await pool.query('SELECT * FROM doctors');
    console.log('--- Doctors ---');
    console.table(doctors);

    const [users] = await pool.query('SELECT id, full_name, email FROM users');
    console.log('\n--- Users ---');
    console.table(users);

    const [apps] = await pool.query('SELECT * FROM appointments');
    console.log('\n--- Appointments ---');
    console.table(apps);
    
    // If no appointments, let's create one for Dr. Ananya Sharma (ID 1) and first user
    if (apps.length === 0 && doctors.length > 0 && users.length > 0) {
      console.log('\nCreating a test appointment for demo...');
      const d = new Date();
      d.setHours(d.getHours() + 1);
      const slot = d.toISOString().slice(0, 19).replace('T', ' ');
      
      await pool.query(
        'INSERT INTO appointments (user_id, doctor_id, token_id, slot_at, status, notes) VALUES (?, ?, ?, ?, ?, ?)',
        [users[0].id, doctors[0].id, 'DEMO-TOKEN-001', slot, 'scheduled', 'Initial consultation for persistent symptoms.']
      );
      console.log('✓ Test appointment created!');
    }
  } catch (e) {
    console.error(e);
  }
  process.exit(0);
}
debugData();
