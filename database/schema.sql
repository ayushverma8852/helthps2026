-- =============================================================================
-- HealthNavigator AI - MySQL 8 Database Schema
-- City: Bhopal, Madhya Pradesh, India (initial demonstration dataset)
-- =============================================================================

CREATE DATABASE IF NOT EXISTS healthnavigator_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE healthnavigator_db;

-- 1. Users & Authentication
CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'ROLE_USER',
  preferred_language VARCHAR(10) NOT NULL DEFAULT 'EN',
  phone VARCHAR(40) NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_active (active)
) ENGINE=InnoDB;

-- 2. Personal Health Profiles
CREATE TABLE IF NOT EXISTS health_profiles (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE,
  date_of_birth DATE NULL,
  age INT NULL,
  biological_sex VARCHAR(30) NULL,
  blood_group VARCHAR(15) NULL,
  city VARCHAR(80) NULL DEFAULT 'Bhopal',
  allergies TEXT NULL,
  chronic_conditions TEXT NULL,
  emergency_contact_name VARCHAR(120) NULL,
  emergency_contact_phone VARCHAR(40) NULL,
  notes TEXT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_profile_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Hospitals
CREATE TABLE IF NOT EXISTS hospitals (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  hospital_type VARCHAR(40) NOT NULL,
  city VARCHAR(80) NOT NULL DEFAULT 'Bhopal',
  area VARCHAR(100) NULL,
  address VARCHAR(300) NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  phone VARCHAR(80) NULL,
  email VARCHAR(160) NULL,
  website VARCHAR(240) NULL,
  emergency_available BOOLEAN NOT NULL DEFAULT FALSE,
  open_24x7 BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT NULL,
  verification_status VARCHAR(30) NOT NULL DEFAULT 'SAMPLE_DEMO',
  data_source VARCHAR(240) NULL,
  last_verified_at DATE NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_hospitals_city_type (city, hospital_type),
  INDEX idx_hospitals_area (area),
  INDEX idx_hospitals_active (active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS hospital_specialties (
  hospital_id BIGINT NOT NULL,
  specialty VARCHAR(100) NOT NULL,
  PRIMARY KEY (hospital_id, specialty),
  CONSTRAINT fk_hosp_spec_hosp FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS hospital_facilities (
  hospital_id BIGINT NOT NULL,
  facility VARCHAR(120) NOT NULL,
  PRIMARY KEY (hospital_id, facility),
  CONSTRAINT fk_hosp_fac_hosp FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Doctors
CREATE TABLE IF NOT EXISTS doctors (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  hospital_id BIGINT NULL,
  full_name VARCHAR(150) NOT NULL,
  specialty VARCHAR(100) NOT NULL,
  qualifications VARCHAR(200) NULL,
  experience_years INT NULL,
  languages_spoken VARCHAR(150) NULL,
  consultation_fee_min DECIMAL(10, 2) NULL,
  consultation_fee_max DECIMAL(10, 2) NULL,
  availability_schedule VARCHAR(200) NULL,
  contact_info VARCHAR(150) NULL,
  bio TEXT NULL,
  verification_status VARCHAR(30) NOT NULL DEFAULT 'SAMPLE_DEMO',
  data_source VARCHAR(240) NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_doctors_specialty (specialty),
  INDEX idx_doctors_hospital (hospital_id),
  CONSTRAINT fk_doctor_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 5. Treatments / Procedures
CREATE TABLE IF NOT EXISTS treatments (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL UNIQUE,
  category VARCHAR(80) NOT NULL,
  specialty VARCHAR(100) NOT NULL,
  description TEXT NULL,
  typical_duration VARCHAR(100) NULL,
  factors_affecting_cost TEXT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_treatments_category (category)
) ENGINE=InnoDB;

-- 6. Medical Cost Records
CREATE TABLE IF NOT EXISTS medical_cost_records (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  treatment_id BIGINT NOT NULL,
  hospital_id BIGINT NULL,
  city VARCHAR(80) NOT NULL DEFAULT 'Bhopal',
  hospital_category VARCHAR(40) NOT NULL,
  min_cost DECIMAL(12, 2) NOT NULL,
  avg_cost DECIMAL(12, 2) NOT NULL,
  max_cost DECIMAL(12, 2) NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  cost_notes TEXT NULL,
  verification_status VARCHAR(30) NOT NULL DEFAULT 'SAMPLE_DEMO',
  data_source VARCHAR(240) NOT NULL,
  last_updated_date DATE NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_cost_lookup (treatment_id, city, hospital_category),
  CONSTRAINT fk_cost_treatment FOREIGN KEY (treatment_id) REFERENCES treatments(id) ON DELETE CASCADE,
  CONSTRAINT fk_cost_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 7. Itemized Cost Breakdown
CREATE TABLE IF NOT EXISTS medical_cost_items (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  cost_record_id BIGINT NOT NULL,
  category VARCHAR(40) NOT NULL,
  item_name VARCHAR(180) NOT NULL,
  min_amount DECIMAL(12, 2) NOT NULL,
  avg_amount DECIMAL(12, 2) NOT NULL,
  max_amount DECIMAL(12, 2) NOT NULL,
  notes VARCHAR(255) NULL,
  CONSTRAINT fk_cost_item_record FOREIGN KEY (cost_record_id) REFERENCES medical_cost_records(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. AI Assistant Conversations
CREATE TABLE IF NOT EXISTS chat_conversations (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  title VARCHAR(180) NOT NULL,
  language VARCHAR(10) NOT NULL DEFAULT 'EN',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_chat_conv_user (user_id),
  CONSTRAINT fk_conv_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. AI Assistant Messages
CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  conversation_id BIGINT NOT NULL,
  sender VARCHAR(20) NOT NULL,
  content LONGTEXT NOT NULL,
  safety_flag VARCHAR(40) NOT NULL DEFAULT 'NONE',
  suggested_specialty VARCHAR(120) NULL,
  model_used VARCHAR(100) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_chat_msg_conv (conversation_id),
  CONSTRAINT fk_msg_conv FOREIGN KEY (conversation_id) REFERENCES chat_conversations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 10. Appointments
CREATE TABLE IF NOT EXISTS appointments (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  hospital_id BIGINT NULL,
  doctor_id BIGINT NULL,
  title VARCHAR(180) NOT NULL,
  provider_name VARCHAR(160) NULL,
  specialty VARCHAR(100) NULL,
  appointment_date DATE NOT NULL,
  appointment_time TIME NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'UPCOMING',
  location VARCHAR(240) NULL,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_appt_user_date (user_id, appointment_date),
  CONSTRAINT fk_appt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_appt_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE SET NULL,
  CONSTRAINT fk_appt_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 11. Health Reminders
CREATE TABLE IF NOT EXISTS health_reminders (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  reminder_type VARCHAR(40) NOT NULL,
  title VARCHAR(180) NOT NULL,
  details TEXT NULL,
  due_date DATE NULL,
  reminder_time TIME NULL,
  frequency VARCHAR(30) NOT NULL DEFAULT 'ONCE',
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  source_note VARCHAR(180) NULL DEFAULT 'User-entered reminder (not a medical prescription)',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_rem_user_due (user_id, due_date),
  CONSTRAINT fk_rem_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 12. Personal Health Notes
CREATE TABLE IF NOT EXISTS health_notes (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  title VARCHAR(180) NOT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'GENERAL',
  content TEXT NOT NULL,
  note_date DATE NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_notes_user_date (user_id, note_date),
  CONSTRAINT fk_notes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 13. Uploaded Medical Reports (Protected, Retention-Managed)
CREATE TABLE IF NOT EXISTS medical_reports (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  stored_filename VARCHAR(255) NOT NULL UNIQUE,
  content_type VARCHAR(100) NOT NULL,
  file_size_bytes BIGINT NOT NULL,
  ocr_engine VARCHAR(60) NULL,
  ocr_status VARCHAR(40) NOT NULL DEFAULT 'PENDING',
  ocr_confidence DOUBLE NULL,
  extracted_text LONGTEXT NULL,
  uncertainty_flags TEXT NULL,
  summary_text LONGTEXT NULL,
  terminology_json LONGTEXT NULL,
  preserved_values_json LONGTEXT NULL,
  questions_for_doctor_json LONGTEXT NULL,
  language VARCHAR(10) NOT NULL DEFAULT 'EN',
  retention_expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_reports_user (user_id),
  INDEX idx_reports_expiry (retention_expires_at),
  CONSTRAINT fk_reports_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 14. Admin / Application Activity Logs
CREATE TABLE IF NOT EXISTS activity_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NULL,
  actor_email VARCHAR(160) NULL,
  action_type VARCHAR(60) NOT NULL,
  entity_type VARCHAR(60) NULL,
  entity_id BIGINT NULL,
  description VARCHAR(400) NOT NULL,
  ip_address VARCHAR(80) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_activity_created (created_at),
  INDEX idx_activity_action (action_type)
) ENGINE=InnoDB;
