const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'medicalaisystem'
};

async function seed() {
  console.log('Connecting to database:', dbConfig.database);
  const conn = await mysql.createConnection(dbConfig);
  
  try {
    console.log('Cleaning up old demo data...');
    await conn.execute('DELETE FROM appointments WHERE notes LIKE "%DEMO%"');
    
    console.log('Ensuring Doctors exist...');
    const doctors = [
      [1, 'Dr. Ananya Sharma', 'General Medicine', 'City General Hospital'],
      [2, 'Dr. Rohit Verma', 'Cardiology', 'Heart Center'],
      [3, 'Dr. Sanjay Patil', 'Pulmonology', 'Chest Clinic'],
      [6, 'Dr. Arjun Mehta', 'Neurology', 'Neuro Care Hospital']
    ];
    for (const d of doctors) {
      const [exists] = await conn.execute('SELECT id FROM doctors WHERE id = ?', [d[0]]);
      if (!exists.length) {
        await conn.execute("INSERT INTO doctors (id, name, specialty, hospital) VALUES (?, ?, ?, ?)", d);
      }
    }

    console.log('Ensuring Patient exists...');
    const [users] = await conn.execute('SELECT id FROM users LIMIT 1');
    let userId;
    if (!users.length) {
      const [res] = await conn.execute(`
        INSERT INTO users (full_name, email, role, age, blood_group, medical_conditions, allergies, guardian_name, guardian_phone, height_cm, weight_kg) 
        VALUES ('Test Patient', 'patient@test.com', 'user', 28, 'O+', 'Type 1 Diabetes, Hypertension', 'Penicillin, Peanuts', 'Aditya Dev', '+91-8000010001', 175, 70)
      `);
      userId = res.insertId;
    } else {
      userId = users[0].id;
      // Also update existing user to have data for demo
      await conn.execute(`
        UPDATE users SET 
          age = 28, blood_group = 'O+', 
          medical_conditions = 'Type 1 Diabetes, Hypertension', 
          allergies = 'Penicillin, Peanuts',
          guardian_name = 'Aditya Dev',
          guardian_phone = '+91-8000010001',
          height_cm = 175, weight_kg = 70
        WHERE id = ?
      `, [userId]);
    }

    console.log('Creating demo appointments...');
    const now = new Date();
    const demoApps = [
      { status: 'priority', note: '🚨 EMERGENCY DEMO: Severe symptoms reported.' },
      { status: 'scheduled', note: 'Regular follow-up for seasonal allergies.' }
    ];

    for (const app of demoApps) {
      const slot = new Date(now);
      slot.setHours(slot.getHours() + 1);
      const slotStr = slot.toISOString().slice(0, 19).replace('T', ' ');
      const tokenId = 'TOKEN-' + Math.random().toString(36).substr(2, 9).toUpperCase();
      
      await conn.execute(`
        INSERT INTO appointments (user_id, doctor_id, token_id, slot_at, status, notes)
        VALUES (?, 1, ?, ?, ?, ?)
      `, [userId, tokenId, slotStr, app.status, app.note]);
    }

    console.log('--------------------------------------------------');
    console.log('SUCCESS! Demo appointments created.');
    console.log('You can now run "npm start" and visit http://localhost:3001/doctor.html');
    console.log('--------------------------------------------------');

  } catch (err) {
    console.error('ERROR SEEDING DATABASE:', err.message);
  } finally {
    await conn.end();
  }
}

seed();
