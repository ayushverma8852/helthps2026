# REST API Documentation — HealthNavigator AI

Base URL: `http://localhost:8080/api`

Protected endpoints require the header:
```http
Authorization: Bearer <JWT_TOKEN>
```

---

## 1. Public & Health Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/actuator/health` | Public | Spring Boot health status |
| `GET` | `/api/public/info` | Public | Platform metadata, disclaimers, emergency numbers, Groq/Tesseract readiness flags |
| `GET` | `/api/public/filters` | Public | Distinct cities, areas, specialties, hospital types |

---

## 2. Authentication & Account

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new `ROLE_USER` account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT token |
| `GET` | `/api/auth/me` | Authenticated | Return current user profile |
| `PUT` | `/api/auth/account` | Authenticated | Update name, phone, preferred language (`EN`/`HI`) |
| `POST` | `/api/auth/change-password` | Authenticated | Change password (verifies current password) |

**Sample Login Request (`POST /api/auth/login`):**
```json
{
  "email": "patient@healthnavigator.demo",
  "password": "Patient@12345"
}
```

---

## 3. Hospitals, Doctors & Comparison

| Method | Path | Auth | Query Params / Body |
| --- | --- | --- | --- |
| `GET` | `/api/hospitals` | Public | `q`, `city`, `area`, `type`, `specialty`, `emergencyOnly` |
| `GET` | `/api/hospitals/{id}` | Public | Hospital detail + linked doctors + sample costs |
| `GET` | `/api/hospitals/compare` | Public | `ids=1,2,3` |
| `GET` | `/api/doctors` | Public | `q`, `specialty`, `city`, `hospitalType`, `language` |
| `GET` | `/api/doctors/{id}` | Public | Single doctor profile |

---

## 4. Medical Cost Estimator

| Method | Path | Auth | Query Params |
| --- | --- | --- | --- |
| `GET` | `/api/costs/treatments` | Public | List active treatments |
| `GET` | `/api/costs/cities` | Public | Available cities |
| `GET` | `/api/costs/estimate` | Public | `treatmentId`, `city`, `category` (optional), `notes` (optional) |
| `GET` | `/api/costs/compare` | Public | `treatmentId`, `city`, `types` (optional) |

---

## 5. AI Healthcare Assistant (Groq API)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/assistant/status` | Authenticated | Groq configuration flag, model name, disclaimer |
| `GET` | `/api/assistant/conversations` | Authenticated | List user's conversations |
| `POST` | `/api/assistant/conversations` | Authenticated | Start new conversation (`{ "title": "...", "language": "EN" }`) |
| `GET` | `/api/assistant/conversations/{id}` | Authenticated | Fetch conversation and messages |
| `POST` | `/api/assistant/conversations/{id}/messages` | Authenticated | Send message (`{ "content": "...", "language": "EN" }`) |
| `DELETE` | `/api/assistant/conversations/{id}` | Authenticated | Delete conversation |

---

## 6. Personalized Healthcare Planner

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/planner/dashboard` | Authenticated | Dashboard KPI counts |
| `GET` / `PUT` | `/api/planner/profile` | Authenticated | Read/update personal health profile |
| `GET` / `POST` | `/api/planner/appointments` | Authenticated | List (`?status=UPCOMING\|COMPLETED`) / create |
| `PUT` / `DELETE` | `/api/planner/appointments/{id}` | Authenticated | Update / delete appointment |
| `GET` / `POST` | `/api/planner/reminders` | Authenticated | List / create user-entered reminder |
| `PUT` / `DELETE` | `/api/planner/reminders/{id}` | Authenticated | Update / delete reminder |
| `PATCH` | `/api/planner/reminders/{id}/toggle` | Authenticated | Toggle completion (`{ "completed": true }`) |
| `GET` / `POST` | `/api/planner/notes` | Authenticated | List / create health note |
| `PUT` / `DELETE` | `/api/planner/notes/{id}` | Authenticated | Update / delete health note |

---

## 7. Medical Report Summarization (OCR + Groq)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/reports/status` | Authenticated | Tesseract & Groq status, retention days, max size |
| `GET` | `/api/reports` | Authenticated | List user's uploaded reports |
| `POST` | `/api/reports/upload` | Authenticated | `multipart/form-data` (`file`, `language`) |
| `GET` | `/api/reports/{id}` | Authenticated | Get single report |
| `PUT` | `/api/reports/{id}/text` | Authenticated | Save reviewed/edited OCR text & re-index values |
| `POST` | `/api/reports/{id}/summarize` | Authenticated | Generate plain-language Groq summary |
| `DELETE` | `/api/reports/{id}` | Authenticated | Permanently delete report record and stored file |

---

## 8. Admin Console (`ROLE_ADMIN` Only)

| Resource | Endpoints |
| --- | --- |
| Stats | `GET /api/admin/stats` |
| Users | `GET /api/admin/users?q=...`, `PATCH /api/admin/users/{id}/status` |
| Hospitals | `GET`, `POST /api/admin/hospitals`, `PUT`, `DELETE /api/admin/hospitals/{id}` |
| Doctors | `GET`, `POST /api/admin/doctors`, `PUT`, `DELETE /api/admin/doctors/{id}` |
| Treatments | `GET`, `POST /api/admin/treatments`, `PUT`, `DELETE /api/admin/treatments/{id}` |
| Cost Records | `GET`, `POST /api/admin/costs`, `PUT`, `DELETE /api/admin/costs/{id}` |
| Activity Logs | `GET /api/admin/activity?actionType=...` |
