# HealthLens AI — Lab Report Analyzer

An Agentic AI Healthcare System that extracts structured data from lab reports,
detects abnormal values, generates patient-friendly summaries, and tracks health
trends across multiple reports.

> ⚠️ **Medical Disclaimer:** This system is informational only and does **not** diagnose
> diseases or recommend treatments. Always consult a qualified healthcare professional.

---

## Quick Start (Windows)

Double-click **`start.bat`** in the project root.

It will:
1. Create a Python virtual environment
2. Install all backend dependencies
3. Install frontend npm packages
4. Launch both servers in separate windows
5. Open your browser at http://localhost:5173

> **First time?** Open `backend/.env` and set your `GEMINI_API_KEY` before running.
> Get a free key at https://aistudio.google.com/app/apikey

---

## Manual Setup

### Prerequisites
- Python 3.11+
- Node.js 18+
- A [Google Gemini API key](https://aistudio.google.com/app/apikey) (free tier available)

### Backend

```bash
cd "INTERN YO/backend"

# 1. Create and activate virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS/Linux

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment
# Copy .env.example to .env and set your GEMINI_API_KEY
copy .env.example .env        # Windows
# cp .env.example .env        # macOS/Linux

# 4. (Optional) Create an admin user
python create_admin.py

# 5. Start the server
uvicorn main:app --reload --port 8000
```

- API base URL: http://localhost:8000
- Interactive API docs: http://localhost:8000/api/docs

### Frontend

```bash
cd "INTERN YO/frontend"

# 1. Install dependencies
npm install

# 2. Start dev server
npm run dev
```

- App URL: http://localhost:5173

---

## Project Structure

```
INTERN YO/
├── start.bat                          # One-click startup (Windows)
├── README.md
│
├── backend/
│   ├── main.py                        # FastAPI app entry point
│   ├── requirements.txt
│   ├── .env                           # Your environment variables (git-ignored)
│   ├── .env.example                   # Template — copy to .env
│   ├── create_admin.py                # Helper: create admin account
│   └── app/
│       ├── agents/
│       │   ├── parser_agent.py        # Agent 1: Extract test data from PDF/image
│       │   ├── abnormality_agent.py   # Agent 2: Classify NORMAL/LOW/HIGH/CRITICAL
│       │   ├── explainer_agent.py     # Agent 3: Patient-friendly explanations (Gemini)
│       │   ├── trend_agent.py         # Agent 4: Trend analysis + doctor questions (Gemini)
│       │   └── summary_agent.py       # Patient summary generator (Gemini)
│       ├── models/models.py           # SQLAlchemy ORM models
│       ├── routers/
│       │   ├── auth.py                # Register, login, profile endpoints
│       │   ├── reports.py             # Upload, list, detail, summary, trends
│       │   └── dashboard.py           # Dashboard stats (patient + admin)
│       ├── schemas/schemas.py         # Pydantic request/response schemas
│       ├── auth.py                    # JWT utilities (encode/decode/verify)
│       ├── config.py                  # App configuration (pydantic-settings)
│       ├── database.py                # SQLAlchemy session setup
│       └── medical_reference.py       # Reference range seeder (20 common tests)
│
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── package.json
    ├── .env                           # VITE_API_URL
    └── src/
        ├── main.jsx                   # React entry point
        ├── App.jsx                    # Routes
        ├── index.css                  # Tailwind + global styles
        ├── api/
        │   ├── axios.js               # Axios instance with interceptors
        │   └── api.js                 # API call functions
        ├── context/
        │   └── AuthContext.jsx        # Auth state (JWT + user)
        ├── components/
        │   ├── Layout.jsx             # App shell (sidebar + navbar)
        │   ├── Sidebar.jsx            # Navigation
        │   ├── Navbar.jsx             # Top bar
        │   ├── ReportCard.jsx         # Report list item
        │   ├── StatusBadge.jsx        # NORMAL/HIGH/LOW/CRITICAL badges
        │   ├── Disclaimer.jsx         # Medical disclaimer banner
        │   ├── LoadingSpinner.jsx
        │   └── ErrorMessage.jsx
        └── pages/
            ├── Login.jsx
            ├── Register.jsx
            ├── Dashboard.jsx          # Overview + quick stats
            ├── UploadReport.jsx       # Drag-and-drop upload
            ├── Reports.jsx            # All reports list
            ├── ReportDetail.jsx       # AI summary + test results + questions
            ├── Trends.jsx             # Recharts trend graphs
            ├── Profile.jsx            # Edit account info
            └── AdminDashboard.jsx     # Admin stats (admin role only)
```

---

## AI Agent Pipeline

When a report is uploaded, 4 agents run in sequence (background task):

| # | Agent | Tool | Output |
|---|-------|------|--------|
| 1 | **Report Parser** | pdfplumber / EasyOCR | Structured test list (name, value, unit, range) |
| 2 | **Abnormality Detector** | Rule-based logic | Status (NORMAL/LOW/HIGH/CRITICAL) + severity |
| 3 | **Medical Explainer** | Gemini API | Patient-friendly explanation per abnormal value |
| 4 | **Trend Analyzer** | Gemini API + DB history | Trend direction, % change, doctor questions |
| + | **Summary Generator** | Gemini API | Overall patient summary |

---

## API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | — | Register new patient |
| POST | `/auth/login` | — | Login, returns JWT |
| GET | `/auth/me` | JWT | Current user profile |
| PUT | `/auth/me` | JWT | Update profile |
| POST | `/reports/upload` | JWT | Upload PDF/image report |
| GET | `/reports` | JWT | List user's reports |
| GET | `/reports/{id}` | JWT | Report + test results |
| GET | `/reports/{id}/summary` | JWT | AI patient summary |
| GET | `/reports/{id}/trends` | JWT | Trend data per test |
| GET | `/reports/{id}/doctor-questions` | JWT | Questions to ask doctor |
| DELETE | `/reports/{id}` | JWT | Delete report |
| GET | `/dashboard` | JWT | Patient dashboard stats |
| GET | `/dashboard/admin` | Admin JWT | Admin system stats |

Full interactive docs: http://localhost:8000/api/docs

---

## Supported File Formats

| Format | Parser | Notes |
|--------|--------|-------|
| PDF | pdfplumber | Best results with digital/text PDFs |
| JPG / PNG | EasyOCR | Scanned or photographed reports |

Max file size: **20 MB**

---

## Medical Reference Data

The following tests are seeded automatically on first run:

Hemoglobin · HbA1c · Glucose · Cholesterol · Triglycerides · HDL · LDL ·
Vitamin D · Vitamin B12 · Creatinine · TSH · WBC · Platelets ·
Uric Acid · ALT · AST · Sodium · Potassium · Iron

New tests can be added to `backend/app/medical_reference.py`.

---

## Security Notes

- Passwords hashed with bcrypt (passlib)
- JWT tokens with configurable expiry (default 24h)
- File type and size validated before processing
- SQLAlchemy ORM prevents SQL injection
- CORS restricted to configured frontend origin
- AI agents never produce diagnoses or treatment recommendations

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `GEMINI_API_KEY not set` | Edit `backend/.env` and add your key || `ModuleNotFoundError` | Run `pip install -r requirements.txt` in venv |
| `npm: not found` | Install Node.js from https://nodejs.org |
| EasyOCR slow on first run | It downloads models (~100 MB) the first time |
| Port 8000 already in use | Change `--port` in start.bat or kill the process |
| Frontend shows blank page | Check that backend is running on port 8000 |
# health-report-
