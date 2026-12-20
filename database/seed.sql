-- =============================================================================
-- HealthNavigator AI - Clearly Labeled Sample Demonstration Seed Script
-- IMPORTANT:
-- Every hospital, doctor, and cost record below is a SAMPLE_DEMO record created
-- solely for demonstrating HealthNavigator AI workflows in Bhopal, MP, India.
-- Coordinates represent approximate neighborhood centers, NOT verified facilities.
-- No real hospital phone numbers, credentials, ratings, or quotations are used.
-- Note: The Spring Boot backend also loads this dataset idempotently at startup
-- when SEED_DEMO_DATA=true. Use this SQL file if you prefer manual inspection.
-- =============================================================================

USE healthnavigator_db;

INSERT INTO hospitals (name, hospital_type, city, area, address, latitude, longitude, phone, email, website, emergency_available, open_24x7, description, verification_status, data_source, last_verified_at, active)
SELECT 'Demo Multi-Specialty Hospital - Arera Colony (Sample)', 'PRIVATE', 'Bhopal', 'Arera Colony',
       'Sample demonstration address, Arera Colony neighborhood, Bhopal, MP', 23.2145000, 77.4344000,
       'Not available (Sample Record)', NULL, NULL, TRUE, TRUE,
       'Sample demonstration private multi-specialty hospital record. Approximate neighborhood pin only; not a verified facility listing.',
       'SAMPLE_DEMO', 'Sample Demonstration Dataset (Not Verified)', CURRENT_DATE, TRUE
WHERE NOT EXISTS (SELECT 1 FROM hospitals WHERE name = 'Demo Multi-Specialty Hospital - Arera Colony (Sample)');

INSERT INTO hospitals (name, hospital_type, city, area, address, latitude, longitude, phone, email, website, emergency_available, open_24x7, description, verification_status, data_source, last_verified_at, active)
SELECT 'Demo Government General Hospital - TT Nagar (Sample)', 'GOVERNMENT', 'Bhopal', 'TT Nagar',
       'Sample demonstration address, TT Nagar neighborhood, Bhopal, MP', 23.2356000, 77.4018000,
       'Not available (Sample Record)', NULL, NULL, TRUE, TRUE,
       'Sample demonstration public/government general hospital record for cost and facility comparison.',
       'SAMPLE_DEMO', 'Sample Demonstration Dataset (Not Verified)', CURRENT_DATE, TRUE
WHERE NOT EXISTS (SELECT 1 FROM hospitals WHERE name = 'Demo Government General Hospital - TT Nagar (Sample)');

INSERT INTO hospitals (name, hospital_type, city, area, address, latitude, longitude, phone, email, website, emergency_available, open_24x7, description, verification_status, data_source, last_verified_at, active)
SELECT 'Demo Charitable Trust Hospital - Kolar Road (Sample)', 'TRUST_CHARITABLE', 'Bhopal', 'Kolar Road',
       'Sample demonstration address, Kolar Road neighborhood, Bhopal, MP', 23.1842000, 77.4195000,
       'Not available (Sample Record)', NULL, NULL, TRUE, TRUE,
       'Sample demonstration charitable trust hospital record illustrating mid-range indicative costs.',
       'SAMPLE_DEMO', 'Sample Demonstration Dataset (Not Verified)', CURRENT_DATE, TRUE
WHERE NOT EXISTS (SELECT 1 FROM hospitals WHERE name = 'Demo Charitable Trust Hospital - Kolar Road (Sample)');

INSERT INTO hospitals (name, hospital_type, city, area, address, latitude, longitude, phone, email, website, emergency_available, open_24x7, description, verification_status, data_source, last_verified_at, active)
SELECT 'Demo Diagnostic & Imaging Center - MP Nagar (Sample)', 'DIAGNOSTIC_CENTER', 'Bhopal', 'MP Nagar',
       'Sample demonstration address, MP Nagar Zone II, Bhopal, MP', 23.2329000, 77.4342000,
       'Not available (Sample Record)', NULL, NULL, FALSE, FALSE,
       'Sample demonstration diagnostic imaging and pathology lab record.',
       'SAMPLE_DEMO', 'Sample Demonstration Dataset (Not Verified)', CURRENT_DATE, TRUE
WHERE NOT EXISTS (SELECT 1 FROM hospitals WHERE name = 'Demo Diagnostic & Imaging Center - MP Nagar (Sample)');

INSERT INTO hospitals (name, hospital_type, city, area, address, latitude, longitude, phone, email, website, emergency_available, open_24x7, description, verification_status, data_source, last_verified_at, active)
SELECT 'Demo Community Health Clinic - Shahpura (Sample)', 'CLINIC', 'Bhopal', 'Shahpura',
       'Sample demonstration address, Shahpura neighborhood, Bhopal, MP', 23.2007000, 77.4275000,
       'Not available (Sample Record)', NULL, NULL, FALSE, FALSE,
       'Sample demonstration outpatient primary-care clinic record.',
       'SAMPLE_DEMO', 'Sample Demonstration Dataset (Not Verified)', CURRENT_DATE, TRUE
WHERE NOT EXISTS (SELECT 1 FROM hospitals WHERE name = 'Demo Community Health Clinic - Shahpura (Sample)');

INSERT INTO hospitals (name, hospital_type, city, area, address, latitude, longitude, phone, email, website, emergency_available, open_24x7, description, verification_status, data_source, last_verified_at, active)
SELECT 'Demo Cardiac & Ortho Care - Rani Kamlapati Area (Sample)', 'PRIVATE', 'Bhopal', 'Rani Kamlapati Area',
       'Sample demonstration address, Habibganj/Rani Kamlapati area, Bhopal, MP', 23.2216000, 77.4385000,
       'Not available (Sample Record)', NULL, NULL, TRUE, TRUE,
       'Sample demonstration specialty care hospital record for cardiology and orthopedics.',
       'SAMPLE_DEMO', 'Sample Demonstration Dataset (Not Verified)', CURRENT_DATE, TRUE
WHERE NOT EXISTS (SELECT 1 FROM hospitals WHERE name = 'Demo Cardiac & Ortho Care - Rani Kamlapati Area (Sample)');
