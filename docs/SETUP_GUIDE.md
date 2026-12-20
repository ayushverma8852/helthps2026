# Beginner Step-by-Step Setup Guide (Windows)

This guide explains every tool and command needed to run **HealthNavigator AI** locally on Windows with zero prior full-stack experience.

---

## 1. Prerequisites Check

On your machine, the following tools are used:

| Tool | Purpose | Check Command |
| --- | --- | --- |
| **Java 21 (JDK)** | Compiles and runs Spring Boot backend | `C:\Program Files\Java\jdk-21\bin\java.exe -version` |
| **Maven 3.9+** | Builds Java backend & downloads dependencies | `mvn -version` (or use `C:\Users\<you>\.m2\apache-maven-3.9.9\bin\mvn.cmd`) |
| **Node.js & npm** | Runs Vite dev server & React frontend | `node -v` and `npm -v` |
| **MySQL Server 8.0** | Stores users, hospitals, costs, planner & reports | Open MySQL Workbench 8.0 CE or `mysql --version` |
| **Tesseract OCR** *(optional for images/scanned PDFs)* | Extracts text from uploaded report images | `tesseract --version` |
| **Groq API Key** *(optional for live AI)* | Powers AI chatbot & report summarization | Create a free key at https://console.groq.com/keys |

### Installing Tesseract OCR on Windows (for Module 6 image OCR)
If `tesseract --version` is not recognized:
- Using Chocolatey (Run PowerShell as Administrator):
  ```powershell
  choco install tesseract -y
  ```
- Or download the UB Mannheim Windows installer from: https://github.com/UB-Mannheim/tesseract/wiki
- Typical install path: `C:\Program Files\Tesseract-OCR\tesseract.exe`.
- Set environment variable if it is not added to `PATH`:
  ```powershell
  $env:TESSERACT_CMD = "C:\Program Files\Tesseract-OCR\tesseract.exe"
  ```
> Note: Even without Tesseract installed, **embedded-text PDFs** still work automatically via Apache PDFBox, and you can paste/edit text directly in the Report Summarizer UI!

---

## 2. Database Setup (MySQL 8)

1. Make sure the **MySQL80** service is running (open `services.msc` or MySQL Workbench to check).
2. You do **not** have to run SQL manually — Hibernate automatically creates/updates all tables, and `DataInitializer` loads Bhopal `SAMPLE_DEMO` records once on first boot.
3. If you prefer creating the schema manually first (for learning or inspecting tables in Workbench), run:
   - `database/schema.sql`
   - `database/seed.sql` (optional reference)

---

## 3. Running the Backend (Spring Boot)

Open a PowerShell terminal in `d:\round 2\backend`:

```powershell
# 1. Tell Maven to use Java 21
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21"

# 2. Configure MySQL credentials (matches your local MySQL root password)
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "YOUR_MYSQL_PASSWORD"

# 3. Optional: Configure Groq AI (never commit your key to Git!)
$env:GROQ_API_KEY = "gsk_your_real_key_here"
$env:GROQ_MODEL = "llama-3.3-70b-versatile"

# 4. Optional: Tesseract OCR path (if not on PATH)
$env:TESSERACT_CMD = "C:\Program Files\Tesseract-OCR\tesseract.exe"

# 5. Start Spring Boot on http://localhost:8080
& "$env:USERPROFILE\.m2\apache-maven-3.9.9\bin\mvn.cmd" spring-boot:run
```

Verify the backend health endpoint in your browser:
- http://localhost:8080/actuator/health → should show `{"status":"UP"}`
- http://localhost:8080/api/public/info → should return JSON with platform metadata and `groqConfigured` / `tesseractAvailable` flags.

---

## 4. Running the Frontend (React + Vite)

Open a **second** PowerShell terminal in `d:\round 2\frontend`:

```powershell
# 1. Copy environment file (optional; defaults to http://localhost:8080/api)
Copy-Item .env.example .env

# 2. Install packages (only needed once)
npm install

# 3. Start Vite dev server
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 5. Common Beginner Troubleshooting

| Problem | Fix |
| --- | --- |
| `Access denied for user 'root'@'localhost'` | Double-check `$env:DB_PASSWORD` matches your MySQL 8 password. |
| `Communications link failure` | Ensure MySQL Server 8.0 service is running on port `3306`. |
| `Port 8080 already in use` | Stop the other app or run with `$env:SERVER_PORT = "8081"` and update `frontend/.env`. |
| `CORS error` in browser console | Verify `ALLOWED_ORIGINS` includes your frontend URL (default `http://localhost:5173`). |
| AI Assistant says `GROQ_API_KEY is not configured` | Set `$env:GROQ_API_KEY` in the **same** terminal before running `mvn spring-boot:run`. |
| Report OCR says `TESSERACT_UNAVAILABLE` | Install Tesseract OCR and set `$env:TESSERACT_CMD`. Embedded-text PDFs work right away. |
