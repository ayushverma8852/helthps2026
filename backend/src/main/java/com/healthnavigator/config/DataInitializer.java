package com.healthnavigator.config;

import com.healthnavigator.model.*;
import com.healthnavigator.model.enums.*;
import com.healthnavigator.repository.*;
import com.healthnavigator.service.ActivityLogService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Loads clearly labeled SAMPLE_DEMO records idempotently on startup when app.seed.enabled=true.
 * No real hospital quotations, phone numbers, ratings, or doctor credentials are fabricated.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);
    private static final String DEMO_SOURCE = "Sample Demonstration Dataset (Not a verified directory or quotation)";

    private final AppProperties props;
    private final UserRepository userRepository;
    private final HealthProfileRepository healthProfileRepository;
    private final HospitalRepository hospitalRepository;
    private final DoctorRepository doctorRepository;
    private final TreatmentRepository treatmentRepository;
    private final MedicalCostRecordRepository costRecordRepository;
    private final AppointmentRepository appointmentRepository;
    private final HealthReminderRepository reminderRepository;
    private final HealthNoteRepository noteRepository;
    private final PasswordEncoder passwordEncoder;
    private final ActivityLogService activityLogService;

    public DataInitializer(
            AppProperties props,
            UserRepository userRepository,
            HealthProfileRepository healthProfileRepository,
            HospitalRepository hospitalRepository,
            DoctorRepository doctorRepository,
            TreatmentRepository treatmentRepository,
            MedicalCostRecordRepository costRecordRepository,
            AppointmentRepository appointmentRepository,
            HealthReminderRepository reminderRepository,
            HealthNoteRepository noteRepository,
            PasswordEncoder passwordEncoder,
            ActivityLogService activityLogService
    ) {
        this.props = props;
        this.userRepository = userRepository;
        this.healthProfileRepository = healthProfileRepository;
        this.hospitalRepository = hospitalRepository;
        this.doctorRepository = doctorRepository;
        this.treatmentRepository = treatmentRepository;
        this.costRecordRepository = costRecordRepository;
        this.appointmentRepository = appointmentRepository;
        this.reminderRepository = reminderRepository;
        this.noteRepository = noteRepository;
        this.passwordEncoder = passwordEncoder;
        this.activityLogService = activityLogService;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!props.getSeed().isEnabled()) {
            log.info("Demo data seeding disabled via app.seed.enabled=false.");
            return;
        }

        User admin = ensureUser(
                "Platform Administrator (Demo)",
                props.getSeed().getAdminEmail(),
                props.getSeed().getAdminPassword(),
                Role.ROLE_ADMIN,
                "EN"
        );
        User patient = ensureUser(
                "Aarav Demo Patient",
                props.getSeed().getPatientEmail(),
                props.getSeed().getPatientPassword(),
                Role.ROLE_USER,
                "EN"
        );

        if (hospitalRepository.count() == 0) {
            seedDirectoryAndCosts();
            activityLogService.log(admin, "SYSTEM_SEED", "SYSTEM", null,
                    "Loaded clearly labeled Bhopal SAMPLE_DEMO hospitals, doctors, treatments, and indicative cost records.");
            log.info("Seeded Bhopal SAMPLE_DEMO healthcare directory and cost records.");
        }

        if (appointmentRepository.countByUserIdAndStatus(patient.getId(), AppointmentStatus.UPCOMING) == 0
                && appointmentRepository.countByUserIdAndStatus(patient.getId(), AppointmentStatus.COMPLETED) == 0) {
            seedDemoPatientPlanner(patient);
        }
    }

    private User ensureUser(String name, String email, String rawPassword, Role role, String lang) {
        return userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            User u = new User();
            u.setFullName(name);
            u.setEmail(email.toLowerCase());
            u.setPasswordHash(passwordEncoder.encode(rawPassword));
            u.setRole(role);
            u.setPreferredLanguage(lang);
            u.setActive(true);
            User saved = userRepository.save(u);

            HealthProfile hp = new HealthProfile();
            hp.setUser(saved);
            hp.setCity("Bhopal");
            if (role == Role.ROLE_USER) {
                hp.setAge(29);
                hp.setBiologicalSex("Prefer not to say");
                hp.setBloodGroup("O+");
                hp.setAllergies("None recorded (Sample profile)");
                hp.setNotes("Sample demonstration health profile. Update with your own details.");
            }
            healthProfileRepository.save(hp);
            return saved;
        });
    }

    private void seedDirectoryAndCosts() {
        Hospital h1 = saveHospital(
                "Demo Multi-Specialty Hospital – Arera Colony (Sample)",
                HospitalType.PRIVATE, "Bhopal", "Arera Colony",
                "Approximate Arera Colony neighborhood pin (Demo record only)",
                23.2145, 77.4344, true, true,
                Set.of("General Medicine", "Cardiology", "Orthopedics", "Pediatrics", "Gynecology", "General Surgery"),
                Set.of("Emergency Unit", "ICU", "MRI & CT Imaging", "Pathology Lab", "Pharmacy", "Cashless Desk (Demo)"),
                "Sample demonstration private multi-specialty hospital used for map, discovery, and comparison workflows."
        );
        Hospital h2 = saveHospital(
                "Demo Government General Hospital – TT Nagar (Sample)",
                HospitalType.GOVERNMENT, "Bhopal", "TT Nagar",
                "Approximate TT Nagar neighborhood pin (Demo record only)",
                23.2356, 77.4018, true, true,
                Set.of("General Medicine", "General Surgery", "Pediatrics", "Gynecology", "Ophthalmology", "Emergency Medicine"),
                Set.of("Emergency Unit", "OPD Block", "General Ward", "Subsidized Diagnostics", "Blood Bank", "Pharmacy"),
                "Sample demonstration public/government general hospital showing subsidized indicative cost categories."
        );
        Hospital h3 = saveHospital(
                "Demo Charitable Trust Hospital – Kolar Road (Sample)",
                HospitalType.TRUST_CHARITABLE, "Bhopal", "Kolar Road",
                "Approximate Kolar Road neighborhood pin (Demo record only)",
                23.1842, 77.4195, true, true,
                Set.of("General Medicine", "Orthopedics", "Gynecology", "Ophthalmology", "ENT", "General Surgery"),
                Set.of("Emergency Unit", "Day-Care Surgery", "Diagnostics Lab", "Semi-Private Wards", "Pharmacy"),
                "Sample demonstration charitable trust hospital illustrating mid-range indicative treatment estimates."
        );
        Hospital h4 = saveHospital(
                "Demo Diagnostic & Imaging Center – MP Nagar (Sample)",
                HospitalType.DIAGNOSTIC_CENTER, "Bhopal", "MP Nagar",
                "Approximate MP Nagar Zone II pin (Demo record only)",
                23.2329, 77.4342, false, false,
                Set.of("Radiology", "Pathology", "Cardiology Diagnostics"),
                Set.of("MRI Suite", "CT Scanner", "2D Echo / ECG", "Digital X-Ray", "Blood Collection Lounge"),
                "Sample demonstration standalone diagnostic and imaging center record."
        );
        Hospital h5 = saveHospital(
                "Demo Community Health Clinic – Shahpura (Sample)",
                HospitalType.CLINIC, "Bhopal", "Shahpura",
                "Approximate Shahpura neighborhood pin (Demo record only)",
                23.2007, 77.4275, false, false,
                Set.of("General Medicine", "Pediatrics", "Preventive Care"),
                Set.of("OPD Consultation Rooms", "Basic Blood Tests", "Immunization Desk", "BP & Glucose Screening"),
                "Sample demonstration neighborhood outpatient clinic for primary consultations."
        );
        Hospital h6 = saveHospital(
                "Demo Cardiac & Ortho Center – Rani Kamlapati Area (Sample)",
                HospitalType.PRIVATE, "Bhopal", "Rani Kamlapati Area",
                "Approximate Habibganj/Rani Kamlapati pin (Demo record only)",
                23.2216, 77.4385, true, true,
                Set.of("Cardiology", "Orthopedics", "Internal Medicine", "Physiotherapy"),
                Set.of("Cath Lab", "ICU", "Operation Theatre", "2D Echo", "Rehab & Physiotherapy", "Emergency Unit"),
                "Sample demonstration specialty hospital record focused on cardiac and orthopedic procedures."
        );
        Hospital h7 = saveHospital(
                "Demo Women & Child Hospital – Bairagarh (Sample)",
                HospitalType.TRUST_CHARITABLE, "Bhopal", "Bairagarh",
                "Approximate Bairagarh neighborhood pin (Demo record only)",
                23.2720, 77.3392, true, true,
                Set.of("Gynecology", "Obstetrics", "Pediatrics", "Neonatology"),
                Set.of("Labour & Delivery Suite", "NICU", "Ultrasound", "Vaccination Clinic", "Emergency Unit"),
                "Sample demonstration maternity and pediatric trust hospital record."
        );
        Hospital h8 = saveHospital(
                "Demo Eye & ENT Care Clinic – Idgah Hills (Sample)",
                HospitalType.CLINIC, "Bhopal", "Idgah Hills",
                "Approximate Idgah Hills neighborhood pin (Demo record only)",
                23.2654, 77.3865, false, false,
                Set.of("Ophthalmology", "ENT"),
                Set.of("Phaco Day-Care OT", "Vision Screening", "Audiometry Room", "OPD Desk"),
                "Sample demonstration day-care eye and ENT clinic record."
        );

        // 12 clearly labeled sample doctor profiles
        saveDoctor(h1, "Dr. Sample Profile A (General Medicine)", "General Medicine", "Sample Qualifications – MBBS, MD (Demo)", 11, "Hindi, English", 400, 700, "Mon–Sat, 10:00 AM – 2:00 PM (Demo)");
        saveDoctor(h1, "Dr. Sample Profile B (Cardiology)", "Cardiology", "Sample Qualifications – MD, DM (Demo)", 14, "Hindi, English", 800, 1200, "Mon–Fri, 11:00 AM – 4:00 PM (Demo)");
        saveDoctor(h2, "Dr. Sample Profile C (General Surgery)", "General Surgery", "Sample Qualifications – MBBS, MS (Demo)", 9, "Hindi, English", 0, 100, "Mon–Sat, 9:00 AM – 1:00 PM (Demo)");
        saveDoctor(h2, "Dr. Sample Profile D (Pediatrics)", "Pediatrics", "Sample Qualifications – MBBS, DCH (Demo)", 8, "Hindi", 0, 100, "Mon–Fri, 9:30 AM – 1:30 PM (Demo)");
        saveDoctor(h3, "Dr. Sample Profile E (Orthopedics)", "Orthopedics", "Sample Qualifications – MBBS, MS Ortho (Demo)", 12, "Hindi, English", 300, 500, "Tue–Sat, 10:00 AM – 3:00 PM (Demo)");
        saveDoctor(h3, "Dr. Sample Profile F (Gynecology)", "Gynecology", "Sample Qualifications – MBBS, DGO (Demo)", 10, "Hindi, English", 250, 450, "Mon–Sat, 11:00 AM – 3:00 PM (Demo)");
        saveDoctor(h4, "Dr. Sample Profile G (Radiology)", "Radiology", "Sample Qualifications – MBBS, MD Radiology (Demo)", 7, "Hindi, English", 400, 600, "Mon–Sat, 9:00 AM – 6:00 PM (Demo)");
        saveDoctor(h5, "Dr. Sample Profile H (Preventive Care)", "General Medicine", "Sample Qualifications – MBBS (Demo)", 6, "Hindi, English", 200, 350, "Mon–Sat, 5:00 PM – 8:30 PM (Demo)");
        saveDoctor(h6, "Dr. Sample Profile I (Interventional Cardiology)", "Cardiology", "Sample Qualifications – MD, DM (Demo)", 16, "Hindi, English", 900, 1500, "Mon–Fri, 10:00 AM – 2:00 PM (Demo)");
        saveDoctor(h6, "Dr. Sample Profile J (Joint Replacement)", "Orthopedics", "Sample Qualifications – MS Ortho (Demo)", 15, "Hindi, English", 700, 1200, "Mon–Thu, 2:00 PM – 6:00 PM (Demo)");
        saveDoctor(h7, "Dr. Sample Profile K (Obstetrics)", "Gynecology", "Sample Qualifications – MBBS, MS OBG (Demo)", 13, "Hindi, English", 250, 500, "Mon–Sat, 10:00 AM – 2:00 PM (Demo)");
        saveDoctor(h8, "Dr. Sample Profile L (Ophthalmology)", "Ophthalmology", "Sample Qualifications – MBBS, MS Ophth (Demo)", 10, "Hindi, English", 350, 600, "Mon–Sat, 10:00 AM – 5:00 PM (Demo)");

        // 12 treatments with realistic indicative Indian rupee ranges (clearly labeled SAMPLE_DEMO)
        Treatment tConsult = saveTreatment("General Physician Consultation", "Outpatient", "General Medicine",
                "Initial outpatient evaluation with a general physician including history review and vitals check.",
                "15–30 minutes", "Hospital category, specialist seniority, follow-up policy, and included basic screening tests.");
        Treatment tCbc = saveTreatment("Complete Blood Count (CBC) & Basic Panel", "Diagnostics", "Pathology",
                "Routine blood screening package evaluating blood cells, basic metabolic indicators, and sugar levels.",
                "Sample collection 15 mins; report same day", "Standalone lab vs hospital lab, home sample collection, add-on biomarker panels.");
        Treatment tMri = saveTreatment("MRI Brain (Plain)", "Diagnostics", "Radiology",
                "Magnetic Resonance Imaging scan of the brain without contrast agent.",
                "30–45 minutes", "1.5T vs 3T scanner strength, contrast usage, sedation requirements, and facility category.");
        Treatment tCt = saveTreatment("CT Scan Chest", "Diagnostics", "Radiology",
                "Cross-sectional computed tomography imaging of the lungs and chest cavity.",
                "15–20 minutes", "Scanner slice count, contrast dye requirement, urgent reporting fee, and hospital tier.");
        Treatment tEcho = saveTreatment("Echocardiography (2D Echo)", "Diagnostics", "Cardiology",
                "Ultrasound-based evaluation of heart chambers, valves, and pumping function.",
                "20–30 minutes", "Whether performed with cardiologist consultation, Doppler add-ons, or inpatient bedside service.");
        Treatment tCataract = saveTreatment("Cataract Surgery (Phacoemulsification)", "Surgery", "Ophthalmology",
                "Day-care eye surgery removing clouded lens and replacing it with an intraocular lens (IOL).",
                "Day-care (few hours)", "Choice of monofocal vs multifocal/toric IOL, eye drop kit, unilateral vs bilateral surgery.");
        Treatment tNormalDel = saveTreatment("Normal Vaginal Delivery", "Maternity", "Gynecology",
                "Standard maternity hospital stay for uncomplicated vaginal delivery.",
                "1–2 days hospital stay", "Room category, epidural analgesia, neonatal care needs, and doctor tier.");
        Treatment tCSection = saveTreatment("Caesarean Section (C-Section)", "Maternity", "Gynecology",
                "Surgical delivery of a baby including operating theatre and inpatient maternity care.",
                "3–4 days hospital stay", "Room type, anaesthesia, emergency vs planned scheduling, NICU observation if needed.");
        Treatment tAppend = saveTreatment("Laparoscopic Appendectomy", "Surgery", "General Surgery",
                "Minimally invasive keyhole surgery to remove an inflamed appendix.",
                "1–3 days hospital stay", "Emergency vs planned admission, infection severity, room type, and laparoscopic consumables.");
        Treatment tGall = saveTreatment("Laparoscopic Cholecystectomy", "Surgery", "General Surgery",
                "Keyhole surgical removal of the gallbladder, commonly for symptomatic gallstones.",
                "1–2 days hospital stay", "Presence of inflammation/stones complexity, pre-op imaging, room class, and hospital tier.");
        Treatment tKnee = saveTreatment("Total Knee Replacement (Single Knee)", "Orthopedics", "Orthopedics",
                "Orthopedic joint replacement procedure replacing damaged knee surfaces with an implant.",
                "4–6 days hospital stay", "Implant brand and material, ICU/ward duration, physiotherapy package, and comorbidities.");
        Treatment tAngio = saveTreatment("Coronary Angiography", "Cardiology", "Cardiology",
                "Diagnostic dye-based imaging of coronary arteries performed in a catheterization lab.",
                "Half-day to 1 day stay", "Radial vs femoral access, contrast dye quantity, observation duration, and hospital tier.");

        // Cost records for Bhopal across Government / Trust / Private / Clinic / Diagnostic
        addCost(tConsult, h2, "Bhopal", HospitalType.GOVERNMENT, 0, 20, 50,
                List.of(item(CostItemCategory.CONSULTATION, "OPD Registration Slip", 0, 20, 50)));
        addCost(tConsult, h5, "Bhopal", HospitalType.CLINIC, 200, 350, 500,
                List.of(item(CostItemCategory.CONSULTATION, "General Physician Consultation", 200, 350, 500)));
        addCost(tConsult, h1, "Bhopal", HospitalType.PRIVATE, 400, 650, 1000,
                List.of(item(CostItemCategory.CONSULTATION, "Hospital OPD Consultation", 400, 600, 900),
                        item(CostItemCategory.ADDITIONAL_EXPENSES, "Registration / File Charges", 0, 50, 100)));

        addCost(tCbc, h2, "Bhopal", HospitalType.GOVERNMENT, 0, 150, 350,
                List.of(item(CostItemCategory.DIAGNOSTIC_TESTS, "Subsidized CBC & Sugar Panel", 0, 150, 350)));
        addCost(tCbc, h4, "Bhopal", HospitalType.DIAGNOSTIC_CENTER, 450, 750, 1200,
                List.of(item(CostItemCategory.DIAGNOSTIC_TESTS, "CBC + Basic Metabolic Panel", 400, 650, 1050),
                        item(CostItemCategory.ADDITIONAL_EXPENSES, "Phlebotomy / Consumables", 50, 100, 150)));
        addCost(tCbc, h1, "Bhopal", HospitalType.PRIVATE, 700, 1100, 1700,
                List.of(item(CostItemCategory.DIAGNOSTIC_TESTS, "Hospital Lab Panel", 600, 950, 1450),
                        item(CostItemCategory.ADDITIONAL_EXPENSES, "Sample Processing / Report", 100, 150, 250)));

        addCost(tMri, h2, "Bhopal", HospitalType.GOVERNMENT, 1500, 2500, 3500,
                List.of(item(CostItemCategory.DIAGNOSTIC_TESTS, "Subsidized MRI Brain Scan", 1500, 2500, 3500)));
        addCost(tMri, h4, "Bhopal", HospitalType.DIAGNOSTIC_CENTER, 3500, 5200, 7500,
                List.of(item(CostItemCategory.DIAGNOSTIC_TESTS, "MRI Brain (Plain) Scan", 3300, 4800, 6900),
                        item(CostItemCategory.ADDITIONAL_EXPENSES, "Radiologist Report & Film/CD", 200, 400, 600)));
        addCost(tMri, h1, "Bhopal", HospitalType.PRIVATE, 5000, 7200, 10500,
                List.of(item(CostItemCategory.DIAGNOSTIC_TESTS, "In-Hospital MRI Brain", 4600, 6700, 9600),
                        item(CostItemCategory.ADDITIONAL_EXPENSES, "Reporting & Admin Fee", 400, 500, 900)));

        addCost(tCt, h2, "Bhopal", HospitalType.GOVERNMENT, 800, 1400, 2200,
                List.of(item(CostItemCategory.DIAGNOSTIC_TESTS, "Subsidized Chest CT", 800, 1400, 2200)));
        addCost(tCt, h4, "Bhopal", HospitalType.DIAGNOSTIC_CENTER, 2200, 3400, 5000,
                List.of(item(CostItemCategory.DIAGNOSTIC_TESTS, "HRCT / Plain Chest CT", 2000, 3100, 4500),
                        item(CostItemCategory.ADDITIONAL_EXPENSES, "Film / Digital Copy", 200, 300, 500)));
        addCost(tCt, h1, "Bhopal", HospitalType.PRIVATE, 3200, 4800, 7000,
                List.of(item(CostItemCategory.DIAGNOSTIC_TESTS, "Hospital Chest CT Suite", 2900, 4400, 6400),
                        item(CostItemCategory.ADDITIONAL_EXPENSES, "Reporting Fee", 300, 400, 600)));

        addCost(tEcho, h2, "Bhopal", HospitalType.GOVERNMENT, 200, 450, 800,
                List.of(item(CostItemCategory.DIAGNOSTIC_TESTS, "2D Echo (Subsidized)", 200, 450, 800)));
        addCost(tEcho, h4, "Bhopal", HospitalType.DIAGNOSTIC_CENTER, 1200, 1800, 2600,
                List.of(item(CostItemCategory.DIAGNOSTIC_TESTS, "2D Echo with Color Doppler", 1200, 1800, 2600)));
        addCost(tEcho, h6, "Bhopal", HospitalType.PRIVATE, 1800, 2700, 3800,
                List.of(item(CostItemCategory.CONSULTATION, "Cardiology Review", 500, 800, 1200),
                        item(CostItemCategory.DIAGNOSTIC_TESTS, "2D Echo + ECG", 1300, 1900, 2600)));

        addCost(tCataract, h2, "Bhopal", HospitalType.GOVERNMENT, 1000, 3500, 7000,
                List.of(item(CostItemCategory.PROCEDURE_CHARGES, "Phaco + Basic Lens (Subsidized)", 500, 2500, 5000),
                        item(CostItemCategory.MEDICINES, "Post-Op Drops", 500, 1000, 2000)));
        addCost(tCataract, h3, "Bhopal", HospitalType.TRUST_CHARITABLE, 12000, 18500, 28000,
                fullBreakdown(400, 700, 1000, 1200, 1800, 2500, 800, 1200, 2000, 8000, 12000, 18500, 1200, 2000, 3000, 400, 800, 1000));
        addCost(tCataract, h8, "Bhopal", HospitalType.CLINIC, 18000, 28000, 48000,
                fullBreakdown(500, 800, 1200, 1500, 2200, 3500, 1000, 1500, 2500, 13000, 20500, 35500, 1500, 2200, 3800, 500, 800, 1500));

        addCost(tNormalDel, h2, "Bhopal", HospitalType.GOVERNMENT, 500, 2500, 6000,
                List.of(item(CostItemCategory.MEDICINES, "Consumables & Medicines", 500, 1500, 3500),
                        item(CostItemCategory.ADDITIONAL_EXPENSES, "Misc. Hospital Expenses", 0, 1000, 2500)));
        addCost(tNormalDel, h7, "Bhopal", HospitalType.TRUST_CHARITABLE, 14000, 22000, 34000,
                fullBreakdown(800, 1200, 2000, 1500, 2500, 4000, 2500, 4500, 7500, 6500, 9500, 14000, 2000, 3300, 4800, 700, 1000, 1700));
        addCost(tNormalDel, h1, "Bhopal", HospitalType.PRIVATE, 25000, 38000, 58000,
                fullBreakdown(1500, 2500, 3500, 2500, 4000, 6000, 6000, 9500, 15500, 10000, 15000, 22000, 3500, 5000, 8000, 1500, 2000, 3000));

        addCost(tCSection, h2, "Bhopal", HospitalType.GOVERNMENT, 2500, 6500, 12000,
                List.of(item(CostItemCategory.PROCEDURE_CHARGES, "Surgical Consumables (Subsidized)", 1500, 3500, 6500),
                        item(CostItemCategory.MEDICINES, "Post-Op Medicines", 1000, 3000, 5500)));
        addCost(tCSection, h7, "Bhopal", HospitalType.TRUST_CHARITABLE, 26000, 38000, 55000,
                fullBreakdown(1200, 1800, 2500, 2800, 4200, 6000, 5000, 8000, 12000, 12000, 17000, 24500, 3800, 5200, 7500, 1200, 1800, 2500));
        addCost(tCSection, h1, "Bhopal", HospitalType.PRIVATE, 45000, 68000, 105000,
                fullBreakdown(2000, 3000, 4500, 4500, 7000, 10500, 10000, 16000, 26000, 20000, 29000, 44000, 6000, 9000, 14000, 2500, 4000, 6000));

        addCost(tAppend, h2, "Bhopal", HospitalType.GOVERNMENT, 2000, 5500, 11000,
                List.of(item(CostItemCategory.PROCEDURE_CHARGES, "Subsidized Surgery & Consumables", 1200, 3000, 6000),
                        item(CostItemCategory.MEDICINES, "Antibiotics & Recovery Meds", 800, 2500, 5000)));
        addCost(tAppend, h3, "Bhopal", HospitalType.TRUST_CHARITABLE, 22000, 33000, 48000,
                fullBreakdown(800, 1200, 1800, 2500, 3800, 5500, 3500, 6000, 9500, 11000, 16000, 22500, 3200, 4500, 6500, 1000, 1500, 2200));
        addCost(tAppend, h1, "Bhopal", HospitalType.PRIVATE, 38000, 56000, 82000,
                fullBreakdown(1500, 2500, 3500, 4000, 6000, 9000, 7500, 12000, 18000, 18000, 26000, 37500, 5000, 7000, 10500, 2000, 2500, 3500));

        addCost(tGall, h2, "Bhopal", HospitalType.GOVERNMENT, 3000, 7000, 13000,
                List.of(item(CostItemCategory.PROCEDURE_CHARGES, "Surgical Package (Subsidized)", 1800, 4200, 7500),
                        item(CostItemCategory.MEDICINES, "Medicines & Consumables", 1200, 2800, 5500)));
        addCost(tGall, h3, "Bhopal", HospitalType.TRUST_CHARITABLE, 26000, 39000, 55000,
                fullBreakdown(1000, 1500, 2000, 3000, 4500, 6500, 4000, 6500, 9500, 13000, 19500, 27000, 3800, 5200, 7500, 1200, 1800, 2500));
        addCost(tGall, h1, "Bhopal", HospitalType.PRIVATE, 42000, 64000, 95000,
                fullBreakdown(1500, 2500, 3500, 4500, 7000, 10500, 8000, 13000, 20000, 20000, 30000, 44000, 6000, 8500, 13000, 2000, 3000, 4000));

        addCost(tKnee, h2, "Bhopal", HospitalType.GOVERNMENT, 45000, 70000, 105000,
                List.of(item(CostItemCategory.PROCEDURE_CHARGES, "Implant & Subsidized OT Package", 38000, 58000, 86000),
                        item(CostItemCategory.MEDICINES, "Peri-Op Medicines & Consumables", 7000, 12000, 19000)));
        addCost(tKnee, h3, "Bhopal", HospitalType.TRUST_CHARITABLE, 110000, 148000, 195000,
                fullBreakdown(2500, 4000, 5500, 6500, 9000, 12000, 14000, 20000, 28000, 68000, 90000, 116500, 14000, 18500, 24000, 5000, 6500, 9000));
        addCost(tKnee, h6, "Bhopal", HospitalType.PRIVATE, 160000, 225000, 310000,
                fullBreakdown(3500, 5000, 7000, 9500, 13500, 18500, 22000, 34000, 48000, 98000, 136500, 186500, 19000, 26000, 36000, 8000, 10000, 14000));

        addCost(tAngio, h2, "Bhopal", HospitalType.GOVERNMENT, 4000, 9500, 16000,
                List.of(item(CostItemCategory.PROCEDURE_CHARGES, "Subsidized Cath Lab & Dye", 2800, 6500, 11000),
                        item(CostItemCategory.MEDICINES, "Consumables & Meds", 1200, 3000, 5000)));
        addCost(tAngio, h6, "Bhopal", HospitalType.PRIVATE, 18000, 29000, 45000,
                fullBreakdown(1500, 2500, 3500, 2500, 4000, 6500, 3000, 5500, 9000, 8000, 12500, 19000, 2000, 3000, 4500, 1000, 1500, 2500));

        // Second demo city (Indore) for city filter demonstration
        addCost(tConsult, null, "Indore", HospitalType.PRIVATE, 450, 700, 1100,
                List.of(item(CostItemCategory.CONSULTATION, "Sample Private OPD Consultation (Indore)", 450, 700, 1100)));
        addCost(tMri, null, "Indore", HospitalType.DIAGNOSTIC_CENTER, 3800, 5600, 8000,
                List.of(item(CostItemCategory.DIAGNOSTIC_TESTS, "Sample MRI Brain Plain (Indore)", 3800, 5600, 8000)));
        addCost(tKnee, null, "Indore", HospitalType.PRIVATE, 170000, 240000, 330000,
                fullBreakdown(4000, 5500, 7500, 10000, 14000, 20000, 24000, 36000, 52000, 104000, 146500, 198500, 20000, 27000, 37000, 8000, 11000, 15000));
    }

    private void seedDemoPatientPlanner(User patient) {
        Appointment a1 = new Appointment();
        a1.setUser(patient);
        a1.setTitle("Annual Preventive Health Checkup (Sample)");
        a1.setProviderName("Demo Physician – Primary Care");
        a1.setSpecialty("General Medicine");
        a1.setAppointmentDate(LocalDate.now().plusDays(5));
        a1.setAppointmentTime(LocalTime.of(10, 30));
        a1.setStatus(AppointmentStatus.UPCOMING);
        a1.setLocation("Shahpura Demo Clinic, Bhopal");
        a1.setNotes("Carry previous CBC report and list of questions.");
        appointmentRepository.save(a1);

        Appointment a2 = new Appointment();
        a2.setUser(patient);
        a2.setTitle("Dental & Eye Screening (Sample)");
        a2.setProviderName("Demo Specialist");
        a2.setSpecialty("Ophthalmology");
        a2.setAppointmentDate(LocalDate.now().plusDays(14));
        a2.setAppointmentTime(LocalTime.of(15, 0));
        a2.setStatus(AppointmentStatus.UPCOMING);
        a2.setLocation("Idgah Hills Demo Clinic, Bhopal");
        a2.setNotes("Routine annual checkup.");
        appointmentRepository.save(a2);

        Appointment a3 = new Appointment();
        a3.setUser(patient);
        a3.setTitle("Routine Blood Work Follow-up (Sample)");
        a3.setProviderName("Demo Physician");
        a3.setSpecialty("General Medicine");
        a3.setAppointmentDate(LocalDate.now().minusDays(20));
        a3.setAppointmentTime(LocalTime.of(11, 0));
        a3.setStatus(AppointmentStatus.COMPLETED);
        a3.setLocation("Arera Colony Demo Hospital, Bhopal");
        a3.setNotes("Reviewed lab panel trends and hydration guidance.");
        appointmentRepository.save(a3);

        HealthReminder r1 = new HealthReminder();
        r1.setUser(patient);
        r1.setReminderType(ReminderType.HEALTH_CHECKUP);
        r1.setTitle("Annual Blood Pressure & Fasting Glucose Check");
        r1.setDetails("Schedule preventive screening with your doctor.");
        r1.setDueDate(LocalDate.now().plusDays(10));
        r1.setFrequency(ReminderFrequency.YEARLY);
        reminderRepository.save(r1);

        HealthReminder r2 = new HealthReminder();
        r2.setUser(patient);
        r2.setReminderType(ReminderType.PREVENTIVE_CARE);
        r2.setTitle("Daily 30-Minute Walk");
        r2.setDetails("Personal wellness reminder entered by user.");
        r2.setDueDate(LocalDate.now());
        r2.setReminderTime(LocalTime.of(7, 0));
        r2.setFrequency(ReminderFrequency.DAILY);
        reminderRepository.save(r2);

        HealthReminder r3 = new HealthReminder();
        r3.setUser(patient);
        r3.setReminderType(ReminderType.MEDICATION_USER_ENTERED);
        r3.setTitle("Vitamin D Supplement (User-entered example)");
        r3.setDetails("Example reminder only — always follow your doctor's instructions.");
        r3.setDueDate(LocalDate.now());
        r3.setReminderTime(LocalTime.of(9, 0));
        r3.setFrequency(ReminderFrequency.WEEKLY);
        r3.setSourceNote("User-entered reminder (not a medical prescription or dosage change)");
        reminderRepository.save(r3);

        HealthNote n1 = new HealthNote();
        n1.setUser(patient);
        n1.setTitle("Questions for Next Consultation");
        n1.setCategory("DOCTOR_QUESTION");
        n1.setContent("1. Should I repeat my CBC and lipid profile in 6 months?\n2. Any dietary adjustments to discuss based on family history?");
        n1.setNoteDate(LocalDate.now());
        noteRepository.save(n1);

        HealthNote n2 = new HealthNote();
        n2.setUser(patient);
        n2.setTitle("Mild Fatigue Log (Sample)");
        n2.setCategory("SYMPTOM_LOG");
        n2.setContent("Noticed mild afternoon tiredness on two workdays this week after late sleep. Tracking hydration and sleep hours.");
        n2.setNoteDate(LocalDate.now().minusDays(3));
        noteRepository.save(n2);
    }

    private Hospital saveHospital(String name, HospitalType type, String city, String area, String address,
                                  double lat, double lng, boolean emergency, boolean open24x7,
                                  Set<String> specialties, Set<String> facilities, String description) {
        Hospital h = new Hospital();
        h.setName(name);
        h.setHospitalType(type);
        h.setCity(city);
        h.setArea(area);
        h.setAddress(address);
        h.setLatitude(BigDecimal.valueOf(lat));
        h.setLongitude(BigDecimal.valueOf(lng));
        h.setPhone("Not available (Sample Record)");
        h.setEmergencyAvailable(emergency);
        h.setOpen24x7(open24x7);
        h.setSpecialties(new LinkedHashSet<>(specialties));
        h.setFacilities(new LinkedHashSet<>(facilities));
        h.setDescription(description);
        h.setVerificationStatus(VerificationStatus.SAMPLE_DEMO);
        h.setDataSource(DEMO_SOURCE);
        h.setLastVerifiedAt(LocalDate.now());
        h.setActive(true);
        return hospitalRepository.save(h);
    }

    private void saveDoctor(Hospital h, String name, String specialty, String quals, int exp,
                            String langs, int feeMin, int feeMax, String schedule) {
        Doctor d = new Doctor();
        d.setHospital(h);
        d.setFullName(name);
        d.setSpecialty(specialty);
        d.setQualifications(quals);
        d.setExperienceYears(exp);
        d.setLanguagesSpoken(langs);
        d.setConsultationFeeMin(BigDecimal.valueOf(feeMin));
        d.setConsultationFeeMax(BigDecimal.valueOf(feeMax));
        d.setAvailabilitySchedule(schedule);
        d.setContactInfo("Demo profile – no real contact number");
        d.setBio("Clearly labeled sample demonstration profile created to illustrate doctor search and hospital linking.");
        d.setVerificationStatus(VerificationStatus.SAMPLE_DEMO);
        d.setDataSource(DEMO_SOURCE);
        d.setActive(true);
        doctorRepository.save(d);
    }

    private Treatment saveTreatment(String name, String category, String specialty, String desc,
                                    String duration, String factors) {
        Treatment t = new Treatment();
        t.setName(name);
        t.setCategory(category);
        t.setSpecialty(specialty);
        t.setDescription(desc);
        t.setTypicalDuration(duration);
        t.setFactorsAffectingCost(factors);
        t.setActive(true);
        return treatmentRepository.save(t);
    }

    private void addCost(Treatment t, Hospital h, String city, HospitalType cat,
                         int min, int avg, int max, List<MedicalCostItem> items) {
        MedicalCostRecord r = new MedicalCostRecord();
        r.setTreatment(t);
        r.setHospital(h);
        r.setCity(city);
        r.setHospitalCategory(cat);
        r.setMinCost(BigDecimal.valueOf(min));
        r.setAvgCost(BigDecimal.valueOf(avg));
        r.setMaxCost(BigDecimal.valueOf(max));
        r.setCurrency("INR");
        r.setCostNotes("Indicative demonstration range in INR. Actual billing varies by patient case, ward class, diagnostics, and hospital policies.");
        r.setVerificationStatus(VerificationStatus.SAMPLE_DEMO);
        r.setDataSource(DEMO_SOURCE);
        r.setLastUpdatedDate(LocalDate.now());
        for (MedicalCostItem i : items) {
            i.setCostRecord(r);
            r.getItems().add(i);
        }
        costRecordRepository.save(r);
    }

    private MedicalCostItem item(CostItemCategory cat, String name, int min, int avg, int max) {
        MedicalCostItem i = new MedicalCostItem();
        i.setCategory(cat);
        i.setItemName(name);
        i.setMinAmount(BigDecimal.valueOf(min));
        i.setAvgAmount(BigDecimal.valueOf(avg));
        i.setMaxAmount(BigDecimal.valueOf(max));
        i.setNotes("Indicative sample line item");
        return i;
    }

    private List<MedicalCostItem> fullBreakdown(
            int cMin, int cAvg, int cMax,
            int dMin, int dAvg, int dMax,
            int rMin, int rAvg, int rMax,
            int pMin, int pAvg, int pMax,
            int mMin, int mAvg, int mMax,
            int aMin, int aAvg, int aMax
    ) {
        return List.of(
                item(CostItemCategory.CONSULTATION, "Specialist Consultations", cMin, cAvg, cMax),
                item(CostItemCategory.DIAGNOSTIC_TESTS, "Pre/Post-Procedure Diagnostics", dMin, dAvg, dMax),
                item(CostItemCategory.ROOM_CHARGES, "Room / Bed / Nursing Stay", rMin, rAvg, rMax),
                item(CostItemCategory.PROCEDURE_CHARGES, "Procedure / OT / Anaesthesia", pMin, pAvg, pMax),
                item(CostItemCategory.MEDICINES, "Medicines & Surgical Consumables", mMin, mAvg, mMax),
                item(CostItemCategory.ADDITIONAL_EXPENSES, "Registration, Diet & Misc.", aMin, aAvg, aMax)
        );
    }
}
