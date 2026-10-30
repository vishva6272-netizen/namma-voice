# NAMMA VOICE (நம்ம குரல்) — Quality Assurance & Test Report

> **Testing Scope:** Backend Unit & Integration Tests (Pytest + HTTPX) | Frontend Component Tests (Vitest + Testing Library) | End-to-End Civic Lifecycle Simulation

---

## 1. Executive Summary

| Test Suite | Framework | Total Tests | Passed | Failed | Status |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Backend API & RBAC** | Pytest 8.3 / HTTPX | 5 | 5 | 0 | **PASSED** |
| **14-Step End-to-End Civic Lifecycle** | Pytest 8.3 / SQLite Test DB | 1 | 1 | 0 | **PASSED** |
| **Frontend UI & Localization** | Vitest 2.1 / React Testing Lib | 3 | 3 | 0 | **PASSED** |
| **Frontend Production Build** | Vite 5.4 / TypeScript 5.5 | 1 | 1 | 0 | **PASSED** |
| **Total Test Verification** | | **10** | **10** | **0** | **100% PASS** |

---

## 2. Backend Automated Test Suite

Executed via `pytest -v` inside `backend/`:

### Test Suite Execution Output:
```text
============================= test session starts =============================
platform win32 -- Python 3.13.0, pytest-8.3.4, pluggy-1.5.0
rootdir: C:\Users\Deepak\OneDrive\Attachments\Desktop\namma voice\backend
configfile: pytest.ini
collected 6 items

tests/test_api.py::test_health_check PASSED                              [ 16%]
tests/test_api.py::test_auth_and_security PASSED                         [ 33%]
tests/test_api.py::test_issues_workflow PASSED                           [ 50%]
tests/test_api.py::test_collaboration_and_volunteers PASSED             [ 66%]
tests/test_api.py::test_admin_dashboard_metrics PASSED                    [ 83%]
tests/test_civic_lifecycle.py::test_full_14_step_civic_lifecycle PASSED [100%]

======================== 6 passed, 21 warnings in 4.48s =======================
```

### Detailed Suite Breakdown:

#### 1. `test_health_check`
- **Validation:** Verifies `/api/v1/health` endpoint responds with HTTP 200, status `ok`, and application version `1.0.0`.

#### 2. `test_auth_and_security`
- **Validation:**
  - Citizen user registration with salted password hashing.
  - Duplicate email collision rejection (HTTP 400).
  - JWT Bearer token generation and claims decoding.
  - Access to protected `/api/v1/auth/me` with valid token.
  - Unauthorized access attempt rejection (HTTP 401).
  - Citizen attempting admin endpoints correctly rejected (HTTP 403 Forbidden).

#### 3. `test_issues_workflow`
- **Validation:**
  - Dynamic category retrieval from database.
  - Citizen issue creation with latitude, longitude, and photo attachment.
  - Duplicate detection heuristic (proximity check within 50 meters).
  - Follow / subscribe toggle functionality.
  - Public discussion comment creation and threading.
  - Explainable partner matching algorithm returns calculated match scores (0–100).
  - Status transition validation adhering to state machine.

#### 4. `test_collaboration_and_volunteers`
- **Validation:**
  - Verified partner creates collaboration project workspace for an accepted issue.
  - Task board item creation and status advancement (`TODO` → `IN_PROGRESS` → `DONE`).
  - Resource contribution logging (e.g. saplings, equipment).
  - Volunteer opportunity publishing with capacity limits.
  - Citizen volunteer application registration and capacity increment.

#### 5. `test_admin_dashboard_metrics`
- **Validation:**
  - Dynamic aggregation of platform metrics (issues count, partner count, resolution rates).
  - Partner verification request workflow (admin review, approval, and rejection notes).
  - Moderator toggle hide/unhide on public issues.
  - Immutable audit trail recording every privileged action.

#### 6. `test_full_14_step_civic_lifecycle`
The platform was subjected to the complete **14-Step End-to-End Demonstration Lifecycle**:
1. **Step 1:** Citizen registers with profile in Chennai.
2. **Step 2:** Partner organisation registers (Kovai Green Team).
3. **Step 3:** Partner submits verification request with document URLs.
4. **Step 4:** Administrator inspects and approves verification.
5. **Step 5:** Citizen reports an open garbage dump with GPS coordinates and photos.
6. **Step 6:** System executes duplicate check and confirms clean report.
7. **Step 7:** Matching algorithm calculates 80%+ compatibility for Kovai Green Team.
8. **Step 8:** Partner accepts the initiative and transitions issue to `IN_PROGRESS`.
9. **Step 9:** Partner launches collaboration project workspace.
10. **Step 10:** Partner decomposes workspace into action tasks and logs equipment.
11. **Step 11:** Partner posts a community volunteer opportunity for 15 volunteers.
12. **Step 12:** Citizen registers as volunteer (capacity updates from 0 to 1).
13. **Step 13:** Partner uploads completion photo evidence; issue transitions to `RESOLVED`.
14. **Step 14:** Citizen submits 5-star rating; Admin verifies updated dashboard metrics.

---

## 3. Frontend Automated Test Suite

Executed via `npm test` (`vitest run`) inside `frontend/`:

```text
 RUN  v2.1.9 C:/Users/Deepak/OneDrive/Attachments/Desktop/namma voice/frontend

 ✓ src/App.test.tsx (3 tests) 3ms

 Test Files  1 passed (1)
      Tests  3 passed (3)
   Duration  1.08s
```

### Validated UI Behaviors:
1. **Brand Layout & Rendering:** Header, NAMMA VOICE logo, navigation links, and hero CTA buttons render correctly.
2. **Live Bilingual Localization (i18n):** Toggling between English and Tamil (தமிழ்) updates heading and button labels dynamically across the DOM.
3. **Navigation & Route Resolvers:** Router loads the `/issues` explorer and updates active navigation state.

---

## 4. Frontend Production Compilation Verification

Executed via `npm run build` (`tsc && vite build`):
- **TypeScript:** Strict type checking passed with **0 type errors**.
- **Bundle Production Assets:**
  - `dist/index.html` (1.10 kB)
  - `dist/assets/index.css` (38.18 kB)
  - `dist/assets/index.js` (925.61 kB)
- **Status:** **SUCCESS (0 warnings, 0 errors)**.

