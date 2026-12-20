# Architecture Overview — HealthNavigator AI

This document explains how HealthNavigator AI works from browser click to MySQL database in beginner-friendly terms.

---

## High-Level System Architecture

```mermaid
flowchart LR
    User["Patient / Admin Browser"] --> React["React + Vite + Tailwind + Leaflet\n(localhost:5173)"]
    React -->|"Axios + JWT Bearer Token"| Security["Spring Security Filter Chain\n(localhost:8080)"]
    Security --> Controllers["REST Controllers\n(/api/*)"]
    Controllers --> Services["Business Services"]
    Services --> JPA["Spring Data JPA / Hibernate"]
    JPA --> MySQL["MySQL 8 Database\n(healthnavigator_db)"]
    Services --> Groq["Groq API\n(Configurable Model)"]
    Services --> OCR["Tesseract OCR CLI\n+ Apache PDFBox"]
    Services --> PrivateFS["Private Upload Directory\n(./uploads, 30-day retention)"]
    React --> OSM["OpenStreetMap Tiles"]
```

---

## Why Each Design Decision Was Made

1. **Java 21 + Spring Boot 3.4.3**: Uses modern Java `record` DTOs for concise, readable API contracts and Spring Security 6 stateless JWT auth.
2. **Stateless JWT + BCrypt**: Passwords are never stored as plain text. After login, the backend returns a signed JWT token; the frontend sends it in `Authorization: Bearer <token>`.
3. **Role-Based Access Control (RBAC)**: Every `/api/admin/**` route requires `ROLE_ADMIN` on both Spring Security's filter chain and `@PreAuthorize`. Frontend route guards improve UX, while backend enforcement provides real security.
4. **Private File Uploads + Magic Byte Validation**: Uploaded medical reports are checked by extension **and** actual file header bytes (magic bytes), renamed to random UUIDs, stored outside public web folders, checked against path traversal, and auto-deleted after the configured retention window via `@Scheduled`.
5. **Safe Tesseract CLI Integration**: Calling Tesseract via `ProcessBuilder` with an argument array avoids shell injection and avoids fragile Windows JNA native DLL version errors common with wrapper JARs. Apache PDFBox extracts embedded PDF text first and renders scanned PDF pages only when needed.
6. **Honest AI & Data Fallbacks**: If `GROQ_API_KEY` or Tesseract is not installed yet, the app never invents fake responses—it tells the user clearly what to configure while keeping the rest of the platform fully usable.

---

## Simplified Entity Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o| HEALTH_PROFILES : has
    USERS ||--o{ CHAT_CONVERSATIONS : owns
    CHAT_CONVERSATIONS ||--o{ CHAT_MESSAGES : contains
    USERS ||--o{ APPOINTMENTS : schedules
    USERS ||--o{ HEALTH_REMINDERS : tracks
    USERS ||--o{ HEALTH_NOTES : writes
    USERS ||--o{ MEDICAL_REPORTS : uploads
    HOSPITALS ||--o{ DOCTORS : employs
    HOSPITALS ||--o{ HOSPITAL_SPECIALTIES : offers
    HOSPITALS ||--o{ HOSPITAL_FACILITIES : provides
    TREATMENTS ||--o{ MEDICAL_COST_RECORDS : priced_by
    HOSPITALS ||--o{ MEDICAL_COST_RECORDS : linked_optional
    MEDICAL_COST_RECORDS ||--o{ MEDICAL_COST_ITEMS : itemized_into
```

---

## Request Lifecycle Example (Cost Estimator)

1. User chooses **MRI Brain (Plain)**, **Bhopal**, **Diagnostic Center** in `CostEstimatorPage.jsx`.
2. Axios sends `GET /api/costs/estimate?treatmentId=3&city=Bhopal&category=DIAGNOSTIC_CENTER`.
3. `CostController` delegates to `CostEstimatorService`.
4. `MedicalCostRecordRepository` runs a parameterized JPA query against MySQL 8.
5. Backend computes indicative `min`, `avg`, `max` plus category comparison records and attaches the mandatory disclaimer.
6. React renders summary KPI cards, the category comparison bar chart, itemized table, data source, and last-updated date.
