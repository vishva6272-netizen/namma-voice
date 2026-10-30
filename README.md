# NAMMA VOICE (நம்ம குரல்)

> **Speak Up. Team Up. Make Change.**  
> **நம்ம குரல், நம்ம ஊரின் மாற்றம்.**  
> *A Full-Stack Civic Issue Reporting & Community Partnership Platform for Tamil Nadu, India*  
> **Aligned with UN Sustainable Development Goal 17:** *Partnerships for the Goals*

---

## 🏛️ About NAMMA VOICE

Conventional grievance redressal portals treat community issues as black-box government complaints that disappear into bureaucratic queues. **NAMMA VOICE** reimagines civic problem-solving through **collaborative civic action**. 

It connects **citizens**, **verified community organisations (NGOs, colleges, volunteer collectives, local businesses)**, and **local authorities** into an open, auditable problem-solving ecosystem. Communities don't just report issues—they assemble verified partner coalitions, allocate real resources, organize volunteer drives, and track transparent before-and-after evidence.

---

## ⚡ Quick Start for Windows 10/11 & VS Code

Getting NAMMA VOICE running takes under two minutes using the automated PowerShell scripts.

### Step 1: Automated Environment Setup & Database Seed
Open **PowerShell** in the project directory and run:

```powershell
.\setup.ps1
```

This single command will:
1. Check for Python 3.10+ and Node.js 18+.
2. Create a virtual environment at `backend/venv` and install all Python requirements.
3. Automatically seed `backend/namma_voice.db` with 10 Tamil Nadu civic categories, verified partner organizations, demo accounts, and real issues across Chennai.
4. Install all frontend npm dependencies.

---

### Step 2: Start the Servers

Open two PowerShell terminal tabs:

#### 🚀 Terminal 1: Backend API (FastAPI)
```powershell
.\start-backend.ps1
```
- **API URL:** [http://127.0.0.1:8000](http://127.0.0.1:8000)
- **Interactive OpenAPI Docs:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **Alternative Redoc Docs:** [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)

#### 🎨 Terminal 2: Frontend Client (React + Vite)
```powershell
.\start-frontend.ps1
```
- **Web Application:** [http://localhost:5173](http://localhost:5173)

---

## 🔑 Demo Accounts & Pre-Configured Roles

The login page at `/login` provides **1-Click Demo Login** buttons. You can also log in manually with the following credentials:

| Role | Email Address | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@nammavoice.org` | `AdminPassword123!` | System metrics, partner verification approvals, user role management, audit inspection. |
| **Moderator** | `moderator@nammavoice.org` | `ModeratorPassword123!` | Reviewing flagged discussions, hiding inappropriate content, community safety. |
| **Verified Partner** | `partner@nammavoice.org` | `PartnerPassword123!` | Accepting initiatives, managing tasks, logging resources, posting volunteer drives. |
| **Citizen** | `citizen@nammavoice.org` | `CitizenPassword123!` | Reporting civic issues, tracking progress, joining volunteer events, submitting feedback. |

---

## 🌐 Full Bilingual Experience (English & தமிழ்)

NAMMA VOICE was built from the ground up for Tamil Nadu. Click the **English / தமிழ்** toggle in the top navigation bar at any point to switch seamlessly between English and Tamil across:
- Navigation bars, headers, and hero banners.
- Issue categories (e.g. *திடக்கழிவு மேலாண்மை*, *சாலைகள் மற்றும் குழிகள்*, *குடிநீர் வழங்கல்*).
- Status badges and priority indicators.
- Form controls, placeholder text, and toast notifications.

---

## 🛠️ Technology Stack

```mermaid
flowchart LR
    subgraph Frontend ["Frontend (Single-Page App)"]
        React["React 18 (TypeScript)"]
        Vite["Vite 5 Bundler"]
        Tailwind["Tailwind CSS System"]
        Leaflet["Leaflet + OpenStreetMap"]
        Recharts["Recharts Visual Analytics"]
        Lucide["Lucide React Icons"]
    end

    subgraph Backend ["Backend (REST API)"]
        FastAPI["FastAPI (Python 3.10+)"]
        Pydantic["Pydantic v2 Validation"]
        SQLAlchemy["SQLAlchemy 2.0 ORM"]
        Bcrypt["bcrypt Password Hashing"]
        JWT["PyJWT Bearer Tokens"]
        Pillow["Pillow Image Sanity Check"]
    end

    subgraph Storage ["Database & Storage"]
        SQLite["SQLite (Local Dev & Testing)"]
        Postgres["PostgreSQL 15+ (Production Ready)"]
        Disk["Local Media Disk (/uploads)"]
    end

    Frontend <--> Backend
    Backend --> Storage
```

---

## ✨ Key Feature Highlights

### 1. Smart Pothole & Road Damage Detection (`/detect`)
- **Direct Camera & Upload Workflow:** Capture road defects directly with phone WebRTC cameras or upload files.
- **Strict Format & Size Guards:** Validates against corrupt files, verifies JPEG/PNG/WebP headers, and enforces 5MB limits.
- **Supported Damage Categories:**
  - `POTHOLE` (சாலைக் குழி ⬤)
  - `CRACKED_ROAD` (விரிசல் அடைந்த சாலை ⚡)
  - `BROKEN_SURFACE` (உடைந்த தளம் ■)
  - `WATERLOGGING` (தேங்கிய மழைநீர் 💧)
  - `OTHER_ROAD_DAMAGE` (பிற சாலைப் பாதிப்புகள் ▲)
- **Honest AI Integration:** Pluggable model interface in `detection_service.py` that never invents fake scores. When weights are unconfigured, cleanly alerts users and enables citizen confirmation. (See [Model Integration Guide](docs/DETECTION_MODEL_GUIDE.md)).

### 2. Digital Road Damage GIS Mapping & Nearby Hazards (`/nearby` & `/hotspots`)
- **Interactive OpenStreetMap GIS:** Built on Leaflet with smooth pan, zoom, custom shape/symbol markers, and locate-me GPS button.
- **Proximity Search (Haversine Formula):** Find issues within customizable radii (1km to 50km) sorted by distance.
- **Coordinate Integrity Policy:** Coordinates validated strictly ($-90 \le \text{lat} \le 90$, $-180 \le \text{lng} \le 180$). Landmark-only reports remain accessible through search and list views without fabricating synthetic GPS points.
- **Spatial Hotspot Analytics:** Locality cluster counts, severity distribution charts (Recharts), and unresolved hazard tracking.

### 3. Tamil-First Multilingual Experience (தமிழ், English, हिन्दी)
- **Tamil Default:** Initial application language defaults to Tamil (`ta`) for local residents, with seamless 3-way toggle.
- **Structured Localization:** Centralized dictionary in `translations.ts` with natural administrative Tamil terminology.
- **Unicode UTF-8:** Native font rendering for Tamil script and Devanagari across all devices.

### 4. Voice Assistance for Inclusive Accessibility
- **Large Action Buttons:** Voice assistant with prominent mic button, clear audio listening wave indicator, and spoken text-to-speech confirmation.
- **Exact Required Tamil CTA:** `“அருகிலுள்ள சாலைப் பாதிப்புகளைப் பார்க்கவும்”` ("View Nearby Road Problems").
- **Voice Commands:** Supports commands like *"அருகில் உள்ள பள்ளங்களைக் காட்டு"*, *"இந்தப் பகுதியில் சேதமடைந்த சாலைகளைக் காட்டு"*, *"Show nearby potholes"*, etc.
- **Complete Text Alternatives:** Every voice feature provides accessible visual button alternatives.

### 5. Municipal Verification & Road Repair Workflow
- **Four-Phase Authority Tracking:**
  - `Verify`: Municipal inspectors review physical or geotagged evidence (`VERIFIED` / `REJECTED`).
  - `Assign`: Dispatch responsible engineering wing (e.g. GCC Road Works) and field crew.
  - `Progress`: Dynamic repair completion percentage slider ($0\%$ to $100\%$) and audit notes.
  - `Resolve`: Transparent record resolution with technical notes and after-fix completion photo evidence.

### 6. Explainable Partner Matching & Civic Lifecycle
- Preserves the full 8-stage civic action lifecycle and UN SDG 17 multi-sector partner coordination.

---

## 🧪 Testing & Verification

NAMMA VOICE includes comprehensive automated test suites for both frontend and backend:

### Run Backend Tests (Pytest):
```powershell
backend\venv\Scripts\python.exe -m pytest backend/tests -v
```
> **Result:** `10 passed in 6.47s` (Covering detection endpoints, coordinate validation, nearby radius math, hotspot grouping, and authority lifecycle).

### Run Frontend Tests (Vitest):
```powershell
cd frontend
npm test
```
> **Result:** `6 passed in 0.95s` (Verifying brand localization, Tamil voice button text, road damage categories, and location precision enums).

### Build Production Bundle:
```powershell
cd frontend
npm run build
```
> **Result:** Strict TypeScript validation passed with `0 errors`, production assets bundled in `dist/`.

---

## 📚 Complete Documentation Index

For in-depth architectural and operational guides, consult the dedicated documentation in the `docs/` folder:

- 🧠 [Road Damage Computer Vision Guide](docs/DETECTION_MODEL_GUIDE.md) — Model weights loader, ONNX/PyTorch integration, and honesty policy.
- 🏛️ [Architecture & System Blueprint](docs/ARCHITECTURE.md) — System architecture, lifecycle state machine, and algorithm math.
- 🗄️ [Database Specification & ER Diagram](docs/DATABASE.md) — Full relational schema, entity relationships, and constraints.
- 🔌 [REST API Specification](docs/API.md) — Detailed request/response reference for all endpoint routers.
- 🔒 [Security & Threat Defense](docs/SECURITY.md) — RBAC matrix, token encryption, and file validation pipeline.
- 🚀 [Deployment & Operations Manual](docs/DEPLOYMENT.md) — Windows setup, Docker Compose, Linux systemd, and Nginx.
- 📖 [Comprehensive User Manual](docs/USER_GUIDE.md) — Step-by-step instructions for Citizens, Partners, Moderators, and Admins.
- 🧪 [Quality Assurance & Test Report](docs/TEST_REPORT.md) — Test results, assertions, and lifecycle verification logs.

---

## 📂 Project Structure

```
namma voice/
├── .gitignore                      # Git ignore patterns
├── .env.example                    # Global environment variables template
├── README.md                       # Master project overview & guide
├── setup.ps1                       # One-click Windows setup script
├── start-backend.ps1               # Backend launcher script (port 8000)
├── start-frontend.ps1              # Frontend launcher script (port 5173)
│
├── docs/                           # Comprehensive documentation
│   ├── ARCHITECTURE.md             # Architecture & data flow
│   ├── DATABASE.md                 # Database schema & ER diagram
│   ├── API.md                      # REST API endpoints reference
│   ├── SECURITY.md                 # Threat modeling & RBAC
│   ├── DEPLOYMENT.md               # Docker & production guides
│   ├── USER_GUIDE.md               # User manuals for all 4 roles
│   └── TEST_REPORT.md              # Automated test verification results
│
├── backend/                        # FastAPI Backend Application
│   ├── requirements.txt            # Python dependencies
│   ├── namma_voice.db              # SQLite development database
│   ├── uploads/                    # Local validated media store
│   ├── app/
│   │   ├── main.py                 # FastAPI application factory
│   │   ├── core/                   # Config, security, DB engine
│   │   ├── models/                 # SQLAlchemy 2.0 ORM models
│   │   ├── schemas/                # Pydantic v2 validation models
│   │   ├── services/               # Core business logic services
│   │   ├── utils/                  # DB seed data & upload validators
│   │   └── api/v1/endpoints/       # 10 modular REST API routers
│   └── tests/                      # Automated Pytest test suites
│
└── frontend/                       # React 18 + Vite + Tailwind Frontend
    ├── package.json                # NPM packages & build scripts
    ├── public/                     # Static assets (custom SVG logo)
    └── src/
        ├── App.tsx                 # Route tree & application layout
        ├── i18n/                   # English & Tamil dictionaries
        ├── hooks/                  # useAuth and useLanguage hooks
        ├── services/               # API client service
        ├── components/             # Reusable UI widgets & Leaflet map
        └── pages/                  # 18 interactive page views
```

---

## 📜 License & Acknowledgements

Created for the community of Tamil Nadu. Dedicated to advancing **United Nations Sustainable Development Goal 17: Partnerships for the Goals**.

