// Clearly labeled SAMPLE_DEMO fallback dataset mirrored directly from
// backend/src/main/java/com/healthnavigator/config/DataInitializer.java
// Used only when the Spring Boot backend on :8080 is unreachable.

const TODAY = new Date().toISOString().slice(0, 10);
const DEMO_SOURCE = 'Sample Demonstration Dataset (Offline Preview — Not a verified directory or quotation)';

function offsetDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function makeItem(id, category, itemName, minAmount, avgAmount, maxAmount) {
  return { id, category, itemName, minAmount, avgAmount, maxAmount, notes: 'Indicative sample line item' };
}

let itemSeq = 1;
function fullBreakdown(
  cMin, cAvg, cMax,
  dMin, dAvg, dMax,
  rMin, rAvg, rMax,
  pMin, pAvg, pMax,
  mMin, mAvg, mMax,
  aMin, aAvg, aMax
) {
  return [
    makeItem(itemSeq++, 'CONSULTATION', 'Specialist Consultations', cMin, cAvg, cMax),
    makeItem(itemSeq++, 'DIAGNOSTIC_TESTS', 'Pre/Post-Procedure Diagnostics', dMin, dAvg, dMax),
    makeItem(itemSeq++, 'ROOM_CHARGES', 'Room / Bed / Nursing Stay', rMin, rAvg, rMax),
    makeItem(itemSeq++, 'PROCEDURE_CHARGES', 'Procedure / OT / Anaesthesia', pMin, pAvg, pMax),
    makeItem(itemSeq++, 'MEDICINES', 'Medicines & Surgical Consumables', mMin, mAvg, mMax),
    makeItem(itemSeq++, 'ADDITIONAL_EXPENSES', 'Registration, Diet & Misc.', aMin, aAvg, aMax),
  ];
}

export const DEMO_USERS = [
  {
    id: 1,
    fullName: 'Platform Administrator (Demo)',
    email: 'admin@healthnavigator.demo',
    role: 'ROLE_ADMIN',
    preferredLanguage: 'EN',
    phone: '',
    active: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    fullName: 'Aarav Demo Patient',
    email: 'patient@healthnavigator.demo',
    role: 'ROLE_USER',
    preferredLanguage: 'EN',
    phone: '',
    active: true,
    createdAt: new Date().toISOString(),
  },
];

export const INITIAL_HOSPITALS = [
  {
    id: 1,
    name: 'Demo Multi-Specialty Hospital – Arera Colony (Sample)',
    hospitalType: 'PRIVATE',
    city: 'Bhopal',
    area: 'Arera Colony',
    address: 'Approximate Arera Colony neighborhood pin (Demo record only)',
    latitude: 23.2145,
    longitude: 77.4344,
    phone: 'Not available (Sample Record)',
    emergencyAvailable: true,
    open24x7: true,
    specialties: ['General Medicine', 'Cardiology', 'Orthopedics', 'Pediatrics', 'Gynecology', 'General Surgery'],
    facilities: ['Emergency Unit', 'ICU', 'MRI & CT Imaging', 'Pathology Lab', 'Pharmacy', 'Cashless Desk (Demo)'],
    description: 'Sample demonstration private multi-specialty hospital used for map, discovery, and comparison workflows.',
    verificationStatus: 'SAMPLE_DEMO',
    dataSource: DEMO_SOURCE,
    lastVerifiedAt: TODAY,
    active: true,
  },
  {
    id: 2,
    name: 'Demo Government General Hospital – TT Nagar (Sample)',
    hospitalType: 'GOVERNMENT',
    city: 'Bhopal',
    area: 'TT Nagar',
    address: 'Approximate TT Nagar neighborhood pin (Demo record only)',
    latitude: 23.2356,
    longitude: 77.4018,
    phone: 'Not available (Sample Record)',
    emergencyAvailable: true,
    open24x7: true,
    specialties: ['General Medicine', 'General Surgery', 'Pediatrics', 'Gynecology', 'Ophthalmology', 'Emergency Medicine'],
    facilities: ['Emergency Unit', 'OPD Block', 'General Ward', 'Subsidized Diagnostics', 'Blood Bank', 'Pharmacy'],
    description: 'Sample demonstration public/government general hospital showing subsidized indicative cost categories.',
    verificationStatus: 'SAMPLE_DEMO',
    dataSource: DEMO_SOURCE,
    lastVerifiedAt: TODAY,
    active: true,
  },
  {
    id: 3,
    name: 'Demo Charitable Trust Hospital – Kolar Road (Sample)',
    hospitalType: 'TRUST_CHARITABLE',
    city: 'Bhopal',
    area: 'Kolar Road',
    address: 'Approximate Kolar Road neighborhood pin (Demo record only)',
    latitude: 23.1842,
    longitude: 77.4195,
    phone: 'Not available (Sample Record)',
    emergencyAvailable: true,
    open24x7: true,
    specialties: ['General Medicine', 'Orthopedics', 'Gynecology', 'Ophthalmology', 'ENT', 'General Surgery'],
    facilities: ['Emergency Unit', 'Day-Care Surgery', 'Diagnostics Lab', 'Semi-Private Wards', 'Pharmacy'],
    description: 'Sample demonstration charitable trust hospital illustrating mid-range indicative treatment estimates.',
    verificationStatus: 'SAMPLE_DEMO',
    dataSource: DEMO_SOURCE,
    lastVerifiedAt: TODAY,
    active: true,
  },
  {
    id: 4,
    name: 'Demo Diagnostic & Imaging Center – MP Nagar (Sample)',
    hospitalType: 'DIAGNOSTIC_CENTER',
    city: 'Bhopal',
    area: 'MP Nagar',
    address: 'Approximate MP Nagar Zone II pin (Demo record only)',
    latitude: 23.2329,
    longitude: 77.4342,
    phone: 'Not available (Sample Record)',
    emergencyAvailable: false,
    open24x7: false,
    specialties: ['Radiology', 'Pathology', 'Cardiology Diagnostics'],
    facilities: ['MRI Suite', 'CT Scanner', '2D Echo / ECG', 'Digital X-Ray', 'Blood Collection Lounge'],
    description: 'Sample demonstration standalone diagnostic and imaging center record.',
    verificationStatus: 'SAMPLE_DEMO',
    dataSource: DEMO_SOURCE,
    lastVerifiedAt: TODAY,
    active: true,
  },
  {
    id: 5,
    name: 'Demo Community Health Clinic – Shahpura (Sample)',
    hospitalType: 'CLINIC',
    city: 'Bhopal',
    area: 'Shahpura',
    address: 'Approximate Shahpura neighborhood pin (Demo record only)',
    latitude: 23.2007,
    longitude: 77.4275,
    phone: 'Not available (Sample Record)',
    emergencyAvailable: false,
    open24x7: false,
    specialties: ['General Medicine', 'Pediatrics', 'Preventive Care'],
    facilities: ['OPD Consultation Rooms', 'Basic Blood Tests', 'Immunization Desk', 'BP & Glucose Screening'],
    description: 'Sample demonstration neighborhood outpatient clinic for primary consultations.',
    verificationStatus: 'SAMPLE_DEMO',
    dataSource: DEMO_SOURCE,
    lastVerifiedAt: TODAY,
    active: true,
  },
  {
    id: 6,
    name: 'Demo Cardiac & Ortho Center – Rani Kamlapati Area (Sample)',
    hospitalType: 'PRIVATE',
    city: 'Bhopal',
    area: 'Rani Kamlapati Area',
    address: 'Approximate Habibganj/Rani Kamlapati pin (Demo record only)',
    latitude: 23.2216,
    longitude: 77.4385,
    phone: 'Not available (Sample Record)',
    emergencyAvailable: true,
    open24x7: true,
    specialties: ['Cardiology', 'Orthopedics', 'Internal Medicine', 'Physiotherapy'],
    facilities: ['Cath Lab', 'ICU', 'Operation Theatre', '2D Echo', 'Rehab & Physiotherapy', 'Emergency Unit'],
    description: 'Sample demonstration specialty hospital record focused on cardiac and orthopedic procedures.',
    verificationStatus: 'SAMPLE_DEMO',
    dataSource: DEMO_SOURCE,
    lastVerifiedAt: TODAY,
    active: true,
  },
  {
    id: 7,
    name: 'Demo Women & Child Hospital – Bairagarh (Sample)',
    hospitalType: 'TRUST_CHARITABLE',
    city: 'Bhopal',
    area: 'Bairagarh',
    address: 'Approximate Bairagarh neighborhood pin (Demo record only)',
    latitude: 23.272,
    longitude: 77.3392,
    phone: 'Not available (Sample Record)',
    emergencyAvailable: true,
    open24x7: true,
    specialties: ['Gynecology', 'Obstetrics', 'Pediatrics', 'Neonatology'],
    facilities: ['Labour & Delivery Suite', 'NICU', 'Ultrasound', 'Vaccination Clinic', 'Emergency Unit'],
    description: 'Sample demonstration maternity and pediatric trust hospital record.',
    verificationStatus: 'SAMPLE_DEMO',
    dataSource: DEMO_SOURCE,
    lastVerifiedAt: TODAY,
    active: true,
  },
  {
    id: 8,
    name: 'Demo Eye & ENT Care Clinic – Idgah Hills (Sample)',
    hospitalType: 'CLINIC',
    city: 'Bhopal',
    area: 'Idgah Hills',
    address: 'Approximate Idgah Hills neighborhood pin (Demo record only)',
    latitude: 23.2654,
    longitude: 77.3865,
    phone: 'Not available (Sample Record)',
    emergencyAvailable: false,
    open24x7: false,
    specialties: ['Ophthalmology', 'ENT'],
    facilities: ['Phaco Day-Care OT', 'Vision Screening', 'Audiometry Room', 'OPD Desk'],
    description: 'Sample demonstration day-care eye and ENT clinic record.',
    verificationStatus: 'SAMPLE_DEMO',
    dataSource: DEMO_SOURCE,
    lastVerifiedAt: TODAY,
    active: true,
  },
];

function makeDoctor(id, hospitalId, fullName, specialty, qualifications, experienceYears, languagesSpoken, min, max, availabilitySchedule) {
  const h = INITIAL_HOSPITALS.find((x) => x.id === hospitalId);
  return {
    id,
    hospitalId,
    hospitalName: h?.name || null,
    hospitalType: h?.hospitalType || null,
    fullName,
    specialty,
    qualifications,
    experienceYears,
    languagesSpoken,
    consultationFeeMin: min,
    consultationFeeMax: max,
    availabilitySchedule,
    contactInfo: 'Demo profile – no real contact number',
    bio: 'Clearly labeled sample demonstration profile created to illustrate doctor search and hospital linking.',
    verificationStatus: 'SAMPLE_DEMO',
    dataSource: DEMO_SOURCE,
    active: true,
  };
}

export const INITIAL_DOCTORS = [
  makeDoctor(1, 1, 'Dr. Sample Profile A (General Medicine)', 'General Medicine', 'Sample Qualifications – MBBS, MD (Demo)', 11, 'Hindi, English', 400, 700, 'Mon–Sat, 10:00 AM – 2:00 PM (Demo)'),
  makeDoctor(2, 1, 'Dr. Sample Profile B (Cardiology)', 'Cardiology', 'Sample Qualifications – MD, DM (Demo)', 14, 'Hindi, English', 800, 1200, 'Mon–Fri, 11:00 AM – 4:00 PM (Demo)'),
  makeDoctor(3, 2, 'Dr. Sample Profile C (General Surgery)', 'General Surgery', 'Sample Qualifications – MBBS, MS (Demo)', 9, 'Hindi, English', 0, 100, 'Mon–Sat, 9:00 AM – 1:00 PM (Demo)'),
  makeDoctor(4, 2, 'Dr. Sample Profile D (Pediatrics)', 'Pediatrics', 'Sample Qualifications – MBBS, DCH (Demo)', 8, 'Hindi', 0, 100, 'Mon–Fri, 9:30 AM – 1:30 PM (Demo)'),
  makeDoctor(5, 3, 'Dr. Sample Profile E (Orthopedics)', 'Orthopedics', 'Sample Qualifications – MBBS, MS Ortho (Demo)', 12, 'Hindi, English', 300, 500, 'Tue–Sat, 10:00 AM – 3:00 PM (Demo)'),
  makeDoctor(6, 3, 'Dr. Sample Profile F (Gynecology)', 'Gynecology', 'Sample Qualifications – MBBS, DGO (Demo)', 10, 'Hindi, English', 250, 450, 'Mon–Sat, 11:00 AM – 3:00 PM (Demo)'),
  makeDoctor(7, 4, 'Dr. Sample Profile G (Radiology)', 'Radiology', 'Sample Qualifications – MBBS, MD Radiology (Demo)', 7, 'Hindi, English', 400, 600, 'Mon–Sat, 9:00 AM – 6:00 PM (Demo)'),
  makeDoctor(8, 5, 'Dr. Sample Profile H (Preventive Care)', 'General Medicine', 'Sample Qualifications – MBBS (Demo)', 6, 'Hindi, English', 200, 350, 'Mon–Sat, 5:00 PM – 8:30 PM (Demo)'),
  makeDoctor(9, 6, 'Dr. Sample Profile I (Interventional Cardiology)', 'Cardiology', 'Sample Qualifications – MD, DM (Demo)', 16, 'Hindi, English', 900, 1500, 'Mon–Fri, 10:00 AM – 2:00 PM (Demo)'),
  makeDoctor(10, 6, 'Dr. Sample Profile J (Joint Replacement)', 'Orthopedics', 'Sample Qualifications – MS Ortho (Demo)', 15, 'Hindi, English', 700, 1200, 'Mon–Thu, 2:00 PM – 6:00 PM (Demo)'),
  makeDoctor(11, 7, 'Dr. Sample Profile K (Obstetrics)', 'Gynecology', 'Sample Qualifications – MBBS, MS OBG (Demo)', 13, 'Hindi, English', 250, 500, 'Mon–Sat, 10:00 AM – 2:00 PM (Demo)'),
  makeDoctor(12, 8, 'Dr. Sample Profile L (Ophthalmology)', 'Ophthalmology', 'Sample Qualifications – MBBS, MS Ophth (Demo)', 10, 'Hindi, English', 350, 600, 'Mon–Sat, 10:00 AM – 5:00 PM (Demo)'),
];

export const INITIAL_TREATMENTS = [
  { id: 1, name: 'General Physician Consultation', category: 'Outpatient', specialty: 'General Medicine', description: 'Initial outpatient evaluation with a general physician including history review and vitals check.', typicalDuration: '15–30 minutes', factorsAffectingCost: 'Hospital category, specialist seniority, follow-up policy, and included basic screening tests.', active: true },
  { id: 2, name: 'Complete Blood Count (CBC) & Basic Panel', category: 'Diagnostics', specialty: 'Pathology', description: 'Routine blood screening package evaluating blood cells, basic metabolic indicators, and sugar levels.', typicalDuration: 'Sample collection 15 mins; report same day', factorsAffectingCost: 'Standalone lab vs hospital lab, home sample collection, add-on biomarker panels.', active: true },
  { id: 3, name: 'MRI Brain (Plain)', category: 'Diagnostics', specialty: 'Radiology', description: 'Magnetic Resonance Imaging scan of the brain without contrast agent.', typicalDuration: '30–45 minutes', factorsAffectingCost: '1.5T vs 3T scanner strength, contrast usage, sedation requirements, and facility category.', active: true },
  { id: 4, name: 'CT Scan Chest', category: 'Diagnostics', specialty: 'Radiology', description: 'Cross-sectional computed tomography imaging of the lungs and chest cavity.', typicalDuration: '15–20 minutes', factorsAffectingCost: 'Scanner slice count, contrast dye requirement, urgent reporting fee, and hospital tier.', active: true },
  { id: 5, name: 'Echocardiography (2D Echo)', category: 'Diagnostics', specialty: 'Cardiology', description: 'Ultrasound-based evaluation of heart chambers, valves, and pumping function.', typicalDuration: '20–30 minutes', factorsAffectingCost: 'Whether performed with cardiologist consultation, Doppler add-ons, or inpatient bedside service.', active: true },
  { id: 6, name: 'Cataract Surgery (Phacoemulsification)', category: 'Surgery', specialty: 'Ophthalmology', description: 'Day-care eye surgery removing clouded lens and replacing it with an intraocular lens (IOL).', typicalDuration: 'Day-care (few hours)', factorsAffectingCost: 'Choice of monofocal vs multifocal/toric IOL, eye drop kit, unilateral vs bilateral surgery.', active: true },
  { id: 7, name: 'Normal Vaginal Delivery', category: 'Maternity', specialty: 'Gynecology', description: 'Standard maternity hospital stay for uncomplicated vaginal delivery.', typicalDuration: '1–2 days hospital stay', factorsAffectingCost: 'Room category, epidural analgesia, neonatal care needs, and doctor tier.', active: true },
  { id: 8, name: 'Caesarean Section (C-Section)', category: 'Maternity', specialty: 'Gynecology', description: 'Surgical delivery of a baby including operating theatre and inpatient maternity care.', typicalDuration: '3–4 days hospital stay', factorsAffectingCost: 'Room type, anaesthesia, emergency vs planned scheduling, NICU observation if needed.', active: true },
  { id: 9, name: 'Laparoscopic Appendectomy', category: 'Surgery', specialty: 'General Surgery', description: 'Minimally invasive keyhole surgery to remove an inflamed appendix.', typicalDuration: '1–3 days hospital stay', factorsAffectingCost: 'Emergency vs planned admission, infection severity, room type, and laparoscopic consumables.', active: true },
  { id: 10, name: 'Laparoscopic Cholecystectomy', category: 'Surgery', specialty: 'General Surgery', description: 'Keyhole surgical removal of the gallbladder, commonly for symptomatic gallstones.', typicalDuration: '1–2 days hospital stay', factorsAffectingCost: 'Presence of inflammation/stones complexity, pre-op imaging, room class, and hospital tier.', active: true },
  { id: 11, name: 'Total Knee Replacement (Single Knee)', category: 'Orthopedics', specialty: 'Orthopedics', description: 'Orthopedic joint replacement procedure replacing damaged knee surfaces with an implant.', typicalDuration: '4–6 days hospital stay', factorsAffectingCost: 'Implant brand and material, ICU/ward duration, physiotherapy package, and comorbidities.', active: true },
  { id: 12, name: 'Coronary Angiography', category: 'Cardiology', specialty: 'Cardiology', description: 'Diagnostic dye-based imaging of coronary arteries performed in a catheterization lab.', typicalDuration: 'Half-day to 1 day stay', factorsAffectingCost: 'Radial vs femoral access, contrast dye quantity, observation duration, and hospital tier.', active: true },
];

function makeCost(id, treatmentId, hospitalId, city, hospitalCategory, minCost, avgCost, maxCost, items) {
  const t = INITIAL_TREATMENTS.find((x) => x.id === treatmentId);
  const h = hospitalId ? INITIAL_HOSPITALS.find((x) => x.id === hospitalId) : null;
  return {
    id,
    treatmentId,
    treatmentName: t?.name || '',
    hospitalId,
    hospitalName: h?.name || null,
    city,
    hospitalCategory,
    minCost,
    avgCost,
    maxCost,
    currency: 'INR',
    costNotes: 'Indicative demonstration range in INR. Actual billing varies by patient case, ward class, diagnostics, and hospital policies.',
    verificationStatus: 'SAMPLE_DEMO',
    dataSource: DEMO_SOURCE,
    lastUpdatedDate: TODAY,
    items,
  };
}

let costSeq = 1;
export const INITIAL_COST_RECORDS = [
  makeCost(costSeq++, 1, 2, 'Bhopal', 'GOVERNMENT', 0, 20, 50, [makeItem(itemSeq++, 'CONSULTATION', 'OPD Registration Slip', 0, 20, 50)]),
  makeCost(costSeq++, 1, 5, 'Bhopal', 'CLINIC', 200, 350, 500, [makeItem(itemSeq++, 'CONSULTATION', 'General Physician Consultation', 200, 350, 500)]),
  makeCost(costSeq++, 1, 1, 'Bhopal', 'PRIVATE', 400, 650, 1000, [makeItem(itemSeq++, 'CONSULTATION', 'Hospital OPD Consultation', 400, 600, 900), makeItem(itemSeq++, 'ADDITIONAL_EXPENSES', 'Registration / File Charges', 0, 50, 100)]),

  makeCost(costSeq++, 2, 2, 'Bhopal', 'GOVERNMENT', 0, 150, 350, [makeItem(itemSeq++, 'DIAGNOSTIC_TESTS', 'Subsidized CBC & Sugar Panel', 0, 150, 350)]),
  makeCost(costSeq++, 2, 4, 'Bhopal', 'DIAGNOSTIC_CENTER', 450, 750, 1200, [makeItem(itemSeq++, 'DIAGNOSTIC_TESTS', 'CBC + Basic Metabolic Panel', 400, 650, 1050), makeItem(itemSeq++, 'ADDITIONAL_EXPENSES', 'Phlebotomy / Consumables', 50, 100, 150)]),
  makeCost(costSeq++, 2, 1, 'Bhopal', 'PRIVATE', 700, 1100, 1700, [makeItem(itemSeq++, 'DIAGNOSTIC_TESTS', 'Hospital Lab Panel', 600, 950, 1450), makeItem(itemSeq++, 'ADDITIONAL_EXPENSES', 'Sample Processing / Report', 100, 150, 250)]),

  makeCost(costSeq++, 3, 2, 'Bhopal', 'GOVERNMENT', 1500, 2500, 3500, [makeItem(itemSeq++, 'DIAGNOSTIC_TESTS', 'Subsidized MRI Brain Scan', 1500, 2500, 3500)]),
  makeCost(costSeq++, 3, 4, 'Bhopal', 'DIAGNOSTIC_CENTER', 3500, 5200, 7500, [makeItem(itemSeq++, 'DIAGNOSTIC_TESTS', 'MRI Brain (Plain) Scan', 3300, 4800, 6900), makeItem(itemSeq++, 'ADDITIONAL_EXPENSES', 'Radiologist Report & Film/CD', 200, 400, 600)]),
  makeCost(costSeq++, 3, 1, 'Bhopal', 'PRIVATE', 5000, 7200, 10500, [makeItem(itemSeq++, 'DIAGNOSTIC_TESTS', 'In-Hospital MRI Brain', 4600, 6700, 9600), makeItem(itemSeq++, 'ADDITIONAL_EXPENSES', 'Reporting & Admin Fee', 400, 500, 900)]),

  makeCost(costSeq++, 4, 2, 'Bhopal', 'GOVERNMENT', 800, 1400, 2200, [makeItem(itemSeq++, 'DIAGNOSTIC_TESTS', 'Subsidized Chest CT', 800, 1400, 2200)]),
  makeCost(costSeq++, 4, 4, 'Bhopal', 'DIAGNOSTIC_CENTER', 2200, 3400, 5000, [makeItem(itemSeq++, 'DIAGNOSTIC_TESTS', 'HRCT / Plain Chest CT', 2000, 3100, 4500), makeItem(itemSeq++, 'ADDITIONAL_EXPENSES', 'Film / Digital Copy', 200, 300, 500)]),
  makeCost(costSeq++, 4, 1, 'Bhopal', 'PRIVATE', 3200, 4800, 7000, [makeItem(itemSeq++, 'DIAGNOSTIC_TESTS', 'Hospital Chest CT Suite', 2900, 4400, 6400), makeItem(itemSeq++, 'ADDITIONAL_EXPENSES', 'Reporting Fee', 300, 400, 600)]),

  makeCost(costSeq++, 5, 2, 'Bhopal', 'GOVERNMENT', 200, 450, 800, [makeItem(itemSeq++, 'DIAGNOSTIC_TESTS', '2D Echo (Subsidized)', 200, 450, 800)]),
  makeCost(costSeq++, 5, 4, 'Bhopal', 'DIAGNOSTIC_CENTER', 1200, 1800, 2600, [makeItem(itemSeq++, 'DIAGNOSTIC_TESTS', '2D Echo with Color Doppler', 1200, 1800, 2600)]),
  makeCost(costSeq++, 5, 6, 'Bhopal', 'PRIVATE', 1800, 2700, 3800, [makeItem(itemSeq++, 'CONSULTATION', 'Cardiology Review', 500, 800, 1200), makeItem(itemSeq++, 'DIAGNOSTIC_TESTS', '2D Echo + ECG', 1300, 1900, 2600)]),

  makeCost(costSeq++, 6, 2, 'Bhopal', 'GOVERNMENT', 1000, 3500, 7000, [makeItem(itemSeq++, 'PROCEDURE_CHARGES', 'Phaco + Basic Lens (Subsidized)', 500, 2500, 5000), makeItem(itemSeq++, 'MEDICINES', 'Post-Op Drops', 500, 1000, 2000)]),
  makeCost(costSeq++, 6, 3, 'Bhopal', 'TRUST_CHARITABLE', 12000, 18500, 28000, fullBreakdown(400, 700, 1000, 1200, 1800, 2500, 800, 1200, 2000, 8000, 12000, 18500, 1200, 2000, 3000, 400, 800, 1000)),
  makeCost(costSeq++, 6, 8, 'Bhopal', 'CLINIC', 18000, 28000, 48000, fullBreakdown(500, 800, 1200, 1500, 2200, 3500, 1000, 1500, 2500, 13000, 20500, 35500, 1500, 2200, 3800, 500, 800, 1500)),

  makeCost(costSeq++, 7, 2, 'Bhopal', 'GOVERNMENT', 500, 2500, 6000, [makeItem(itemSeq++, 'MEDICINES', 'Consumables & Medicines', 500, 1500, 3500), makeItem(itemSeq++, 'ADDITIONAL_EXPENSES', 'Misc. Hospital Expenses', 0, 1000, 2500)]),
  makeCost(costSeq++, 7, 7, 'Bhopal', 'TRUST_CHARITABLE', 14000, 22000, 34000, fullBreakdown(800, 1200, 2000, 1500, 2500, 4000, 2500, 4500, 7500, 6500, 9500, 14000, 2000, 3300, 4800, 700, 1000, 1700)),
  makeCost(costSeq++, 7, 1, 'Bhopal', 'PRIVATE', 25000, 38000, 58000, fullBreakdown(1500, 2500, 3500, 2500, 4000, 6000, 6000, 9500, 15500, 10000, 15000, 22000, 3500, 5000, 8000, 1500, 2000, 3000)),

  makeCost(costSeq++, 8, 2, 'Bhopal', 'GOVERNMENT', 2500, 6500, 12000, [makeItem(itemSeq++, 'PROCEDURE_CHARGES', 'Surgical Consumables (Subsidized)', 1500, 3500, 6500), makeItem(itemSeq++, 'MEDICINES', 'Post-Op Medicines', 1000, 3000, 5500)]),
  makeCost(costSeq++, 8, 7, 'Bhopal', 'TRUST_CHARITABLE', 26000, 38000, 55000, fullBreakdown(1200, 1800, 2500, 2800, 4200, 6000, 5000, 8000, 12000, 12000, 17000, 24500, 3800, 5200, 7500, 1200, 1800, 2500)),
  makeCost(costSeq++, 8, 1, 'Bhopal', 'PRIVATE', 45000, 68000, 105000, fullBreakdown(2000, 3000, 4500, 4500, 7000, 10500, 10000, 16000, 26000, 20000, 29000, 44000, 6000, 9000, 14000, 2500, 4000, 6000)),

  makeCost(costSeq++, 9, 2, 'Bhopal', 'GOVERNMENT', 2000, 5500, 11000, [makeItem(itemSeq++, 'PROCEDURE_CHARGES', 'Subsidized Surgery & Consumables', 1200, 3000, 6000), makeItem(itemSeq++, 'MEDICINES', 'Antibiotics & Recovery Meds', 800, 2500, 5000)]),
  makeCost(costSeq++, 9, 3, 'Bhopal', 'TRUST_CHARITABLE', 22000, 33000, 48000, fullBreakdown(800, 1200, 1800, 2500, 3800, 5500, 3500, 6000, 9500, 11000, 16000, 22500, 3200, 4500, 6500, 1000, 1500, 2200)),
  makeCost(costSeq++, 9, 1, 'Bhopal', 'PRIVATE', 38000, 56000, 82000, fullBreakdown(1500, 2500, 3500, 4000, 6000, 9000, 7500, 12000, 18000, 18000, 26000, 37500, 5000, 7000, 10500, 2000, 2500, 3500)),

  makeCost(costSeq++, 10, 2, 'Bhopal', 'GOVERNMENT', 3000, 7000, 13000, [makeItem(itemSeq++, 'PROCEDURE_CHARGES', 'Surgical Package (Subsidized)', 1800, 4200, 7500), makeItem(itemSeq++, 'MEDICINES', 'Medicines & Consumables', 1200, 2800, 5500)]),
  makeCost(costSeq++, 10, 3, 'Bhopal', 'TRUST_CHARITABLE', 26000, 39000, 55000, fullBreakdown(1000, 1500, 2000, 3000, 4500, 6500, 4000, 6500, 9500, 13000, 19500, 27000, 3800, 5200, 7500, 1200, 1800, 2500)),
  makeCost(costSeq++, 10, 1, 'Bhopal', 'PRIVATE', 42000, 64000, 95000, fullBreakdown(1500, 2500, 3500, 4500, 7000, 10500, 8000, 13000, 20000, 20000, 30000, 44000, 6000, 8500, 13000, 2000, 3000, 4000)),

  makeCost(costSeq++, 11, 2, 'Bhopal', 'GOVERNMENT', 45000, 70000, 105000, [makeItem(itemSeq++, 'PROCEDURE_CHARGES', 'Implant & Subsidized OT Package', 38000, 58000, 86000), makeItem(itemSeq++, 'MEDICINES', 'Peri-Op Medicines & Consumables', 7000, 12000, 19000)]),
  makeCost(costSeq++, 11, 3, 'Bhopal', 'TRUST_CHARITABLE', 110000, 148000, 195000, fullBreakdown(2500, 4000, 5500, 6500, 9000, 12000, 14000, 20000, 28000, 68000, 90000, 116500, 14000, 18500, 24000, 5000, 6500, 9000)),
  makeCost(costSeq++, 11, 6, 'Bhopal', 'PRIVATE', 160000, 225000, 310000, fullBreakdown(3500, 5000, 7000, 9500, 13500, 18500, 22000, 34000, 48000, 98000, 136500, 186500, 19000, 26000, 36000, 8000, 10000, 14000)),

  makeCost(costSeq++, 12, 2, 'Bhopal', 'GOVERNMENT', 4000, 9500, 16000, [makeItem(itemSeq++, 'PROCEDURE_CHARGES', 'Subsidized Cath Lab & Dye', 2800, 6500, 11000), makeItem(itemSeq++, 'MEDICINES', 'Consumables & Meds', 1200, 3000, 5000)]),
  makeCost(costSeq++, 12, 6, 'Bhopal', 'PRIVATE', 18000, 29000, 45000, fullBreakdown(1500, 2500, 3500, 2500, 4000, 6500, 3000, 5500, 9000, 8000, 12500, 19000, 2000, 3000, 4500, 1000, 1500, 2500)),

  makeCost(costSeq++, 1, null, 'Indore', 'PRIVATE', 450, 700, 1100, [makeItem(itemSeq++, 'CONSULTATION', 'Sample Private OPD Consultation (Indore)', 450, 700, 1100)]),
  makeCost(costSeq++, 3, null, 'Indore', 'DIAGNOSTIC_CENTER', 3800, 5600, 8000, [makeItem(itemSeq++, 'DIAGNOSTIC_TESTS', 'Sample MRI Brain Plain (Indore)', 3800, 5600, 8000)]),
  makeCost(costSeq++, 11, null, 'Indore', 'PRIVATE', 170000, 240000, 330000, fullBreakdown(4000, 5500, 7500, 10000, 14000, 20000, 24000, 36000, 52000, 104000, 146500, 198500, 20000, 27000, 37000, 8000, 11000, 15000)),
];

export const INITIAL_PLANNER = {
  profile: {
    city: 'Bhopal',
    age: 29,
    biologicalSex: 'Prefer not to say',
    bloodGroup: 'O+',
    allergies: 'None recorded (Sample profile)',
    chronicConditions: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    notes: 'Sample demonstration health profile. Update with your own details.',
  },
  appointments: [
    {
      id: 1,
      title: 'Annual Preventive Health Checkup (Sample)',
      providerName: 'Demo Physician – Primary Care',
      specialty: 'General Medicine',
      appointmentDate: offsetDate(5),
      appointmentTime: '10:30:00',
      status: 'UPCOMING',
      location: 'Shahpura Demo Clinic, Bhopal',
      notes: 'Carry previous CBC report and list of questions.',
    },
    {
      id: 2,
      title: 'Dental & Eye Screening (Sample)',
      providerName: 'Demo Specialist',
      specialty: 'Ophthalmology',
      appointmentDate: offsetDate(14),
      appointmentTime: '15:00:00',
      status: 'UPCOMING',
      location: 'Idgah Hills Demo Clinic, Bhopal',
      notes: 'Routine annual checkup.',
    },
    {
      id: 3,
      title: 'Routine Blood Work Follow-up (Sample)',
      providerName: 'Demo Physician',
      specialty: 'General Medicine',
      appointmentDate: offsetDate(-20),
      appointmentTime: '11:00:00',
      status: 'COMPLETED',
      location: 'Arera Colony Demo Hospital, Bhopal',
      notes: 'Reviewed lab panel trends and hydration guidance.',
    },
  ],
  reminders: [
    {
      id: 1,
      reminderType: 'HEALTH_CHECKUP',
      title: 'Annual Blood Pressure & Fasting Glucose Check',
      details: 'Schedule preventive screening with your doctor.',
      dueDate: offsetDate(10),
      reminderTime: '09:00:00',
      frequency: 'YEARLY',
      completed: false,
    },
    {
      id: 2,
      reminderType: 'PREVENTIVE_CARE',
      title: 'Daily 30-Minute Walk',
      details: 'Personal wellness reminder entered by user.',
      dueDate: TODAY,
      reminderTime: '07:00:00',
      frequency: 'DAILY',
      completed: false,
    },
    {
      id: 3,
      reminderType: 'MEDICATION_USER_ENTERED',
      title: 'Vitamin D Supplement (User-entered example)',
      details: 'Example reminder only — always follow your doctor’s instructions.',
      dueDate: TODAY,
      reminderTime: '09:00:00',
      frequency: 'WEEKLY',
      completed: false,
    },
  ],
  notes: [
    {
      id: 1,
      title: 'Questions for Next Consultation',
      category: 'DOCTOR_QUESTION',
      content: '1. Should I repeat my CBC and lipid profile in 6 months?\n2. Any dietary adjustments to discuss based on family history?',
      noteDate: TODAY,
    },
    {
      id: 2,
      title: 'Mild Fatigue Log (Sample)',
      category: 'SYMPTOM_LOG',
      content: 'Noticed mild afternoon tiredness on two workdays this week after late sleep. Tracking hydration and sleep hours.',
      noteDate: offsetDate(-3),
    },
  ],
};

export const INITIAL_REPORTS = [
  {
    id: 1,
    originalFilename: 'sample_cbc_demo.pdf',
    fileSizeBytes: 84210,
    ocrStatus: 'EXTRACTED',
    ocrEngine: 'Demo Sample Fixture',
    ocrConfidence: 97,
    language: 'EN',
    uncertaintyFlags: '',
    createdAt: new Date().toISOString(),
    retentionExpiresAt: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
    extractedText:
      'Complete Blood Count (CBC) — Sample Demo Report\nHemoglobin: 11.8 g/dL (Ref: 12.0 - 15.5)\nWBC Count: 7.4 10^3/uL (Ref: 4.0 - 11.0)\nRBC Count: 4.5 10^6/uL (Ref: 4.2 - 5.4)\nPlatelets: 245 10^3/uL (Ref: 150 - 450)',
    preservedValues: [
      { parameter: 'Hemoglobin', value: '11.8', unit: 'g/dL', referenceRange: '12.0 - 15.5' },
      { parameter: 'WBC Count', value: '7.4', unit: '10^3/uL', referenceRange: '4.0 - 11.0' },
      { parameter: 'RBC Count', value: '4.5', unit: '10^6/uL', referenceRange: '4.2 - 5.4' },
      { parameter: 'Platelets', value: '245', unit: '10^3/uL', referenceRange: '150 - 450' },
    ],
    summaryText:
      'Sample preview summary: White blood cells, red blood cells, and platelets appear within the printed sample reference ranges. Hemoglobin (11.8 g/dL) sits just below the 12.0–15.5 g/dL sample reference range. Please review these figures directly with a qualified physician — this educational preview is not a diagnosis.',
    terminology: [
      { term: 'Hemoglobin', explanation: 'Protein in red blood cells that carries oxygen throughout the body.' },
      { term: 'WBC Count', explanation: 'White blood cells involved in immune defense against infection.' },
      { term: 'Platelets', explanation: 'Tiny cell fragments that help blood clot properly.' },
    ],
    questionsForDoctor: [
      'Does a hemoglobin level of 11.8 g/dL warrant follow-up testing or dietary adjustments?',
      'When should I repeat a routine CBC test?',
    ],
  },
];

export const INITIAL_ACTIVITY = [
  { id: 1, actionType: 'SYSTEM_SEED', actorEmail: 'system@healthnavigator.demo', description: 'Loaded Bhopal SAMPLE_DEMO hospitals, doctors, treatments, and cost records (offline preview).', createdAt: new Date().toISOString() },
];
