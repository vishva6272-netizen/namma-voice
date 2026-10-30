# NAMMA VOICE (நம்ம குரல்) — Architecture & Design Specification

> **Brand Tagline:** Speak Up. Team Up. Make Change.  
> **Tamil Tagline:** நம்ம குரல், நம்ம ஊரின் மாற்றம்.  
> **UN SDG Alignment:** Goal 17 — Partnerships for the Goals.

---

## 1. System Overview

**NAMMA VOICE** is a full-stack civic collaboration platform built specifically for Tamil Nadu, India. Unlike conventional grievance portals that simply log citizen complaints into black-box government queues, NAMMA VOICE bridges the gap between **citizens**, **verified community organisations (NGOs, colleges, volunteer collectives, local businesses)**, and **local authorities**.

The system is architected as a decoupled, responsive client-server model:
- **Frontend Client:** React 18 with TypeScript, Vite, Tailwind CSS, React Router v6, Leaflet Maps, and Recharts.
- **Backend API:** Python 3.10+ with FastAPI, Pydantic v2, SQLAlchemy 2.0, bcrypt password hashing, and PyJWT tokens.
- **Data Layer:** SQLite for lightweight zero-dependency local development; PostgreSQL-ready for containerized cloud deployment.

---

## 2. High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Presentation Layer (Browser / Mobile)"]
        UI["React 18 + Vite SPA"]
        i18n["Bilingual i18n Engine (EN / தமிழ்)"]
        Map["Leaflet OpenStreetMap View"]
        Charts["Recharts Civic Analytics"]
        AuthCtx["React Auth Context & Token Store"]
    end

    subgraph APILayer ["FastAPI Application Gateway (:8000)"]
        Router["FastAPI REST Router (/api/v1)"]
        CORS["CORS & Request Middleware"]
        Security["JWT & RBAC Security Layer"]
        
        subgraph Services ["Domain Business Services"]
            AuthSvc["Auth & User Service"]
            IssueSvc["Issue & Lifecycle Service"]
            MatchSvc["Explainable Matching Engine (0-100)"]
            CollabSvc["Collaboration & Task Workspace"]
            VolSvc["Volunteer Opportunities Service"]
            NotifSvc["In-App Notification Dispatcher"]
            AuditSvc["Administrative Audit Logger"]
            UploadSvc["Pillow Image Sanity & Storage"]
        end
    end

    subgraph DataLayer ["Persistence & Storage Layer"]
        DB[("SQLAlchemy Engine\nSQLite / PostgreSQL")]
        Disk[("Local Storage\n/uploads (Validated Media)")]
    end

    UI <--> Router
    Router --> Security
    Security --> Services
    Services --> DB
    UploadSvc --> Disk
```

---

## 3. End-to-End Civic Issue Lifecycle

NAMMA VOICE enforces a strict, auditable state machine for every community report to prevent bogus status manipulation and ensure accountability.

```mermaid
stateDiagram-v2
    [*] --> REPORTED: Citizen Submits Issue with GPS & Photo
    REPORTED --> VERIFIED: Auto-dedup / Moderator Checks Authenticity
    REPORTED --> REJECTED: Flagged as Spam / Duplicate / Malicious
    
    VERIFIED --> TRIAGED: Categorized, Priority Set, Locality Bound
    TRIAGED --> MATCHING: Algorithm Dispatches Invites to Matching NGOs
    
    MATCHING --> IN_PROGRESS: Verified Partner Accepts & Creates Workspace
    IN_PROGRESS --> UNDER_REVIEW: Partner Submits Resolution Evidence
    
    UNDER_REVIEW --> RESOLVED: Citizen / Admin Confirms Completion
    UNDER_REVIEW --> IN_PROGRESS: Additional Remediation Requested
    
    RESOLVED --> CLOSED: Feedback Logged & Milestone Archived
    CLOSED --> [*]
```

### Lifecycle Stage Definitions

1. **`REPORTED`**: An authenticated or anonymous citizen logs a local problem (pothole, water leak, waste accumulation, street lamp failure) with geo-coordinates, locality, and optional photographic proof.
2. **`VERIFIED`**: The issue passes automated duplicate heuristic detection (50m distance radius + matching category) and moderation verification.
3. **`TRIAGED`**: Severity (Low, Medium, High, Critical) and jurisdiction are confirmed.
4. **`MATCHING`**: The explainable matching engine computes compatibility scores against verified organisations and notifies relevant partners.
5. **`IN_PROGRESS`**: A verified partner organisation (or coalition of organisations) accepts the initiative and launches a collaboration workspace with milestone tasks.
6. **`UNDER_REVIEW`**: Fieldwork is concluded; partner submits before/after photographic evidence and resource expenditure records.
7. **`RESOLVED`**: The reporting citizen and platform administrators inspect the evidence and verify satisfactory completion.
8. **`CLOSED`**: Public feedback and ratings are permanently archived into the community scorecard.

---

## 4. Explainable Partner Matching Algorithm

Rather than an opaque black box, NAMMA VOICE features an explainable 100-point weighted affinity score that matches incoming community issues with registered, verified local partners.

```mermaid
pie title Partner Matching Score Distribution (Total: 100 Points)
    "Locality & Ward Alignment" : 35
    "Category & Domain Expertise" : 30
    "Resource Availability & Capability" : 20
    "Historical Resolution Track Record" : 15
```

### Mathematical Scoring Formulation

$$ \text{Total Match Score} = S_{\text{locality}} + S_{\text{expertise}} + S_{\text{resources}} + S_{\text{reputation}} $$

Where:

1. **Locality Match ($S_{\text{locality}} \in [0, 35]$):**
   - Exact ward / district match (e.g., both in `Mylapore, Chennai`): **+35 points**.
   - Partial district overlap: **+15 points**.
   - Out of territory: **0 points**.

2. **Domain Expertise ($S_{\text{expertise}} \in [0, 30]$):**
   - Partner explicitly covers the issue's category (e.g., `Solid Waste Management`, `Water Supply`): **+30 points**.
   - Generalist / secondary focus: **+10 points**.

3. **Resource Alignment ($S_{\text{resources}} \in [0, 20]$):**
   - Partner profile lists relevant assets (e.g., trucks, volunteer teams, tools, saplings): **+20 points**.
   - General volunteers only: **+10 points**.

4. **Historical Track Record ($S_{\text{reputation}} \in [0, 15]$):**
   - $\ge 5$ verified resolved collaborations: **+15 points**.
   - $1 - 4$ verified resolved collaborations: **+10 points**.
   - Newly verified organization: **+5 points**.

Partners scoring $\ge 50$ are highlighted with visual badges on the issue detail page and receive automated platform invitations.

---

## 5. Security & RBAC Architecture

The platform enforces Role-Based Access Control (RBAC) across four tiers:

| Feature / Action | Citizen | Partner Organisation | Moderator | Administrator |
| :--- | :---: | :---: | :---: | :---: |
| **Browse Public Issues & Maps** | Yes | Yes | Yes | Yes |
| **Report New Civic Issue** | Yes | Yes | Yes | Yes |
| **Follow & Comment on Issues** | Yes | Yes | Yes | Yes |
| **Create / Manage Organisation** | No | Yes (Must be verified) | No | Yes |
| **Launch Collaboration Workspace** | No | Yes | No | Yes |
| **Assign Workspace Tasks** | No | Yes (Lead/Member) | No | Yes |
| **Publish Volunteer Opportunities** | No | Yes | No | Yes |
| **Apply as Volunteer** | Yes | Yes | Yes | Yes |
| **Moderate / Hide Flagged Content**| No | No | Yes | Yes |
| **Approve Partner Verifications** | No | No | No | Yes |
| **Inspect System Audit Logs** | No | No | No | Yes |
| **Modify User Roles & Bans** | No | No | No | Yes |

---

## 6. Monorepo Directory Organization

```
namma voice/
├── .gitignore                      # Git ignore patterns for venv, node_modules, db, uploads
├── .env.example                    # Global environment variables template
├── README.md                       # Comprehensive quickstart & user guide
├── setup.ps1                       # Automated Windows setup & database seed script
├── start-backend.ps1               # FastAPI launch script (port 8000)
├── start-frontend.ps1              # React Vite launch script (port 5173)
│
├── docs/                           # Architecture, database, API, and security documentation
│   ├── ARCHITECTURE.md             # This architecture blueprint
│   ├── DATABASE.md                 # Entity-Relationship diagram and schema specs
│   ├── API.md                      # OpenAPI / REST endpoint documentation
│   ├── SECURITY.md                 # Threat modeling, RBAC, and file security
│   ├── DEPLOYMENT.md               # Production deployment manual (Docker / Linux)
│   ├── USER_GUIDE.md               # User manuals for all 4 system roles
│   └── TEST_REPORT.md              # Test run results and coverage analysis
│
├── backend/                        # Python FastAPI Backend
│   ├── requirements.txt            # Python dependencies (FastAPI, SQLAlchemy, bcrypt, etc.)
│   ├── pytest.ini                  # Pytest configuration
│   ├── namma_voice.db              # SQLite development database (auto-seeded)
│   ├── uploads/                    # Local storage for validated photographic evidence
│   ├── app/
│   │   ├── main.py                 # FastAPI application factory and lifespan hooks
│   │   ├── core/                   # Configuration, database engine, JWT security
│   │   ├── models/                 # SQLAlchemy 2.0 ORM declarative models (18 entities)
│   │   ├── schemas/                # Pydantic v2 validation and serialization schemas
│   │   ├── services/               # Core business logic (matching, lifecycle, RBAC)
│   │   ├── utils/                  # Data seeders and Pillow upload verifiers
│   │   └── api/v1/endpoints/       # 10 modular REST API endpoint routers
│   └── tests/                      # Automated test suites (Auth, Workflow, 14-Step Lifecycle)
│
└── frontend/                       # React 18 + TypeScript + Vite Frontend
    ├── package.json                # Frontend dependencies
    ├── vite.config.ts              # Vite bundler configuration
    ├── tailwind.config.js          # Brand design system palette and typography
    ├── public/                     # Static assets (custom SVG brand logo)
    └── src/
        ├── App.tsx                 # Master routing tree and layout provider
        ├── main.tsx                # React DOM root entry point
        ├── i18n/                   # English and Tamil (தமிழ்) translation dictionaries
        ├── hooks/                  # useAuth and useLanguage React hooks
        ├── services/               # Axios/fetch typed API client
        ├── components/             # Reusable UI widgets (Navbar, Footer, Badges, Leaflet Map)
        └── pages/                  # 18 interactive views spanning citizen, partner, & admin
```

