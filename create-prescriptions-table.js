require('dotenv').config();
const { pool } = require('./src/db');

async function createPrescriptionsTable() {
  try {
    console.log('Creating prescriptions table...');
    
    const createTableSQL = `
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
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
        INDEX idx_user_prescriptions (user_id, is_active),
        INDEX idx_doctor_prescriptions (doctor_id),
        INDEX idx_appointment (appointment_id)
      ) ENGINE=InnoDB
    `;
    
    await pool.execute(createTableSQL);
    console.log('✅ Prescriptions table created successfully!');
    
  } catch (error) {
    console.error('❌ Error creating prescriptions table:', error);
  } finally {
    process.exit(0);
  }
}

createPrescriptionsTable();
