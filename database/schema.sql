-- AI Medical Appointment System — MySQL schema
CREATE DATABASE IF NOT EXISTS medicalaisystem CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE medicalaisystem;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  gender ENUM('male', 'female', 'other') NOT NULL DEFAULT 'other',
  guardian_name VARCHAR(120) NOT NULL,
  guardian_phone VARCHAR(32) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admins (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  role_level ENUM('superadmin', 'manager') NOT NULL DEFAULT 'superadmin',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS doctors (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  specialty VARCHAR(120) NOT NULL,
  hospital VARCHAR(200) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  email VARCHAR(255) NOT NULL,
  bio TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS appointments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED NOT NULL,
  slot_at DATETIME NOT NULL,
  status ENUM('scheduled', 'completed', 'cancelled') NOT NULL DEFAULT 'scheduled',
  notes TEXT,
  symptom_regions JSON NULL,
  reminder_sent TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
  INDEX idx_slot (slot_at),
  INDEX idx_user (user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS emergency_events (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  reason TEXT NOT NULL,
  source ENUM('chat', 'body_map', 'manual') NOT NULL,
  guardian_phone VARCHAR(32) NOT NULL,
  sms_status VARCHAR(64) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS medical_conditions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED NOT NULL,
  condition_name VARCHAR(200) NOT NULL,
  condition_code VARCHAR(50) NULL, -- ICD-10 code if available
  severity ENUM('mild', 'moderate', 'severe', 'critical') NOT NULL DEFAULT 'moderate',
  diagnosis_date DATE NOT NULL,
  notes TEXT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  certified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE,
  INDEX idx_user_condition (user_id, is_active),
  INDEX idx_doctor (doctor_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS health_tracking (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  condition_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  tracking_type ENUM('symptoms', 'vitals', 'medication', 'general') NOT NULL DEFAULT 'general',
  severity_score TINYINT NULL, -- 1-10 scale for symptom severity
  temperature DECIMAL(4,1) NULL, -- Body temperature in Celsius
  blood_pressure VARCHAR(20) NULL, -- e.g., "120/80"
  heart_rate SMALLINT NULL, -- BPM
  weight DECIMAL(5,2) NULL, -- kg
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
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS prescriptions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  appointment_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED NOT NULL,
  prescription_date DATE NOT NULL,
  diagnosis TEXT NOT NULL,
  medicines JSON NOT NULL, -- Array of medicine objects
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
) ENGINE=InnoDB;

INSERT INTO doctors (name, specialty, hospital, phone, email, bio) VALUES
('Dr. Ananya Sharma', 'General Medicine', 'City General Hospital', '+91-9000010001', 'ananya.sharma@hospital.in', 'Primary care and preventive health.'),
('Dr. Rohit Verma', 'Cardiology', 'Heart Care Institute', '+91-9000010002', 'rohit.verma@hospital.in', 'Chest pain, hypertension, and heart health.'),
('Dr. Priya Nair', 'Dermatology', 'Skin & Wellness Clinic', '+91-9000010003', 'priya.nair@clinic.in', 'Skin conditions and allergies.'),
('Dr. Vikram Singh', 'Orthopedics', 'Bone & Joint Center', '+91-9000010004', 'vikram.singh@center.in', 'Fractures, joint pain, sports injuries.'),
('Dr. Meera Iyer', 'Pediatrics', 'Children''s Health Hospital', '+91-9000010005', 'meera.iyer@hospital.in', 'Child health and vaccinations.'),
('Dr. Arjun Mehta', 'Neurology', 'Neuro Care Hospital', '+91-9000010006', 'arjun.mehta@hospital.in', 'Headaches, seizures, neurological symptoms.'),
('Dr. Kavita Reddy', 'Gynecology', 'Women''s Health Center', '+91-9000010007', 'kavita.reddy@center.in', 'Women''s reproductive health.'),
('Dr. Sanjay Patil', 'Pulmonology', 'Lung & Chest Clinic', '+91-9000010008', 'sanjay.patil@clinic.in', 'Asthma, cough, breathing difficulty.');
