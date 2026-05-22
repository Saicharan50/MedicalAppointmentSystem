const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function runSchema() {
  try {
    // Read schema file
    const schemaPath = path.join(__dirname, 'database', 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    // Connect to MySQL (without database first)
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: 'sai123',
      port: 3006
    });
    
    console.log('Connected to MySQL, running schema...');
    
    // Create database if not exists
    await connection.execute('CREATE DATABASE IF NOT EXISTS medicalaisystem CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
    console.log('✓ Database created/verified');
    
    // Switch to the database
    await connection.changeUser({ database: 'medicalaisystem' });
    console.log('✓ Using medicalaisystem database');
    
    // Create tables manually
    const tables = [
      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(120) NOT NULL,
        phone VARCHAR(32) NOT NULL,
        gender ENUM('male', 'female', 'other') NOT NULL DEFAULT 'other',
        guardian_name VARCHAR(120) NOT NULL,
        guardian_phone VARCHAR(32) NOT NULL,
        date_of_birth DATE NULL,
        age INT UNSIGNED NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB`,
      
      // Admins table
      `CREATE TABLE IF NOT EXISTS admins (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(120) NOT NULL,
        phone VARCHAR(32) NOT NULL,
        role_level ENUM('superadmin', 'manager') NOT NULL DEFAULT 'superadmin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB`,
      
      // Doctors table
      `CREATE TABLE IF NOT EXISTS doctors (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        specialty VARCHAR(120) NOT NULL,
        hospital VARCHAR(200) NOT NULL,
        phone VARCHAR(32) NOT NULL,
        email VARCHAR(255) NOT NULL,
        bio TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB`,
      
      // Medical conditions table
      `CREATE TABLE IF NOT EXISTS medical_conditions (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNSIGNED NOT NULL,
        doctor_id INT UNSIGNED NOT NULL,
        condition_name VARCHAR(200) NOT NULL,
        condition_code VARCHAR(50) NULL,
        severity ENUM('mild', 'moderate', 'severe', 'critical') NOT NULL DEFAULT 'moderate',
        diagnosis_date DATE NOT NULL,
        notes TEXT NULL,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        certified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
        INDEX idx_user_condition (user_id, is_active),
        INDEX idx_doctor (doctor_id)
      ) ENGINE=InnoDB`,
      
      // Updated appointments table with AI recommendations and token system
      `CREATE TABLE IF NOT EXISTS appointments (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNSIGNED NOT NULL,
        doctor_id INT UNSIGNED NOT NULL,
        token_id VARCHAR(20) NOT NULL UNIQUE,
        slot_at DATETIME NOT NULL,
        status ENUM('scheduled', 'completed', 'cancelled') NOT NULL DEFAULT 'scheduled',
        notes TEXT,
        symptom_regions JSON NULL,
        reminder_sent TINYINT(1) NOT NULL DEFAULT 0,
        
        -- AI recommendation fields
        ai_recommended_specialty VARCHAR(120) NULL,
        ai_recommended_doctor VARCHAR(120) NULL,
        ai_urgency_level ENUM('URGENT', 'HIGH', 'MEDIUM', 'ROUTINE') NULL,
        ai_reasoning TEXT NULL,
        ai_estimated_duration VARCHAR(50) NULL,
        ai_confidence_score DECIMAL(3,2) NULL,
        
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
        INDEX idx_slot (slot_at),
        INDEX idx_user (user_id),
        INDEX idx_token (token_id),
        INDEX idx_ai_urgency (ai_urgency_level)
      ) ENGINE=InnoDB`,
      
      // Health tracking table
      `CREATE TABLE IF NOT EXISTS health_tracking (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        condition_id INT UNSIGNED NOT NULL,
        user_id INT UNSIGNED NOT NULL,
        tracking_type ENUM('symptoms', 'vitals', 'medication', 'general') NOT NULL DEFAULT 'general',
        severity_score TINYINT NULL,
        temperature DECIMAL(4,1) NULL,
        blood_pressure VARCHAR(20) NULL,
        heart_rate SMALLINT NULL,
        weight DECIMAL(5,2) NULL,
        medication_adherence ENUM('taken', 'skipped', 'late', 'unknown') NULL,
        notes TEXT NULL,
        requires_follow_up BOOLEAN NOT NULL DEFAULT FALSE,
        follow_up_completed BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (condition_id) REFERENCES medical_conditions(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_condition_tracking (condition_id, created_at),
        INDEX idx_user_tracking (user_id, created_at),
        INDEX idx_follow_up (requires_follow_up, follow_up_completed)
      ) ENGINE=InnoDB`
    ];
    
    for (const tableSQL of tables) {
      try {
        await connection.execute(tableSQL);
        console.log('✓ Table created successfully');
      } catch (error) {
        if (error.code !== 'ER_TABLE_EXISTS_ERROR') {
          console.error('Error creating table:', error.message);
        }
      }
    }
    
    await connection.end();
    console.log('Schema update completed successfully!');
    
  } catch (error) {
    console.error('Failed to run schema:', error);
  }
}

runSchema();
