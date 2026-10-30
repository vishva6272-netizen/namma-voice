# NAMMA VOICE (நம்ம குரல்) — REST API Documentation

> **Base URL:** `http://127.0.0.1:8000/api/v1`  
> **Interactive Swagger UI:** `http://127.0.0.1:8000/docs`  
> **Redoc Specification:** `http://127.0.0.1:8000/redoc`

All authenticated endpoints require an `Authorization` HTTP header with an active Bearer JWT token:
```http
Authorization: Bearer <jwt_access_token>
```

---

## 1. Authentication Endpoints (`/api/v1/auth`)

### `POST /auth/register`
Register a new citizen or partner account.
- **Access:** Public
- **Request Body:**
  ```json
  {
    "email": "citizen@example.com",
    "password": "SecurePassword123!",
    "full_name": "Murugan Velu",
    "role": "citizen",
    "phone_number": "+91 98765 43210",
    "district": "Chennai",
    "preferred_lang": "ta"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "access_token": "eyJhbGciOiJIUzI1NiIsIn...",
    "token_type": "bearer",
    "user": {
      "id": 14,
      "email": "citizen@example.com",
      "role": "citizen",
      "profile": {
        "full_name": "Murugan Velu",
        "district": "Chennai",
        "preferred_lang": "ta"
      }
    }
  }
  ```

### `POST /auth/login`
Authenticate with email and password to receive a JWT access token.
- **Access:** Public
- **Request Body (`application/x-www-form-urlencoded` or JSON):**
  ```json
  {
    "username": "admin@nammavoice.org",
    "password": "AdminPassword123!"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "access_token": "eyJhbGciOiJIUzI1NiIsIn...",
    "token_type": "bearer",
    "user": {
      "id": 1,
      "email": "admin@nammavoice.org",
      "role": "admin",
      "is_verified": true
    }
  }
  ```

### `GET /auth/me`
Retrieve currently authenticated user details and profile.
- **Access:** Authenticated (Any Role)
- **Response (200 OK):** Returns current `UserOut` schema.

---

## 2. Issue Management (`/api/v1/issues`)

### `GET /issues/`
Retrieve filtered and paginated community issues for the public explorer and map.
- **Access:** Public
- **Query Parameters:**
  - `category_id` (optional int)
  - `status` (optional string, e.g. `REPORTED`, `IN_PROGRESS`, `RESOLVED`)
  - `district` (optional string, e.g. `Chennai`)
  - `locality` (optional string query)
  - `search` (optional keyword search against title and description)
- **Response (200 OK):** Array of `IssueOut` items.

### `POST /issues/`
Submit a new community problem report. Automatically runs duplicate detection heuristic against existing issues within 50 meters.
- **Access:** Authenticated Citizen or Partner
- **Request Body:**
  ```json
  {
    "title": "Severe Pothole on Usman Road Flyover",
    "description": "Deep ditch causing severe traffic hazard and frequent two-wheeler skids.",
    "category_id": 2,
    "locality": "T. Nagar",
    "district": "Chennai",
    "pincode": "600017",
    "latitude": 13.0418,
    "longitude": 80.2341,
    "is_anonymous": false,
    "attachments": [
      {
        "file_url": "/uploads/pothole_evidence.jpg",
        "caption": "Photo of pothole taken from pedestrian path",
        "attachment_phase": "INITIAL"
      }
    ]
  }
  ```
- **Response (201 Created):** Created `IssueOut` object with initial status `REPORTED`.

### `GET /issues/{id}`
Retrieve complete detail of an issue including full lifecycle timeline, public comments, attachments, and resolution feedback.
- **Access:** Public
- **Response (200 OK):** Full `IssueOut` structure.

### `PATCH /issues/{id}/status`
Advance or update the lifecycle stage of an issue according to valid state machine transitions.
- **Access:** Partner, Moderator, or Admin
- **Request Body:**
  ```json
  {
    "status": "IN_PROGRESS",
    "comment": "Field remediation work underway by Clean Chennai volunteers."
  }
  ```
- **Response (200 OK):** Updated `IssueOut` with new status entry in `status_history`.

### `GET /issues/{id}/matching-partners`
Compute and return ranked partner organisations for an issue with explainable score breakdowns.
- **Access:** Public
- **Response (200 OK):**
  ```json
  [
    {
      "organisation": {
        "id": 1,
        "name": "Clean Chennai Foundation",
        "is_verified": true
      },
      "score": 90,
      "breakdown": {
        "locality_match": 35,
        "expertise_match": 30,
        "resource_match": 10,
        "track_record": 15
      },
      "explanation": "Operating in Chennai with deep expertise in Solid Waste Management (15+ prior resolutions)."
    }
  ]
  ```

### `POST /issues/{id}/feedback`
Submit citizen satisfaction rating and testimonial on a resolved issue.
- **Access:** Authenticated Citizen
- **Request Body:**
  ```json
  {
    "rating": 5,
    "comments": "The site was completely cleared and swept within 48 hours. Excellent teamwork!"
  }
  ```
- **Response (201 Created):** `FeedbackOut` record.

---

## 3. Partner Organisations (`/api/v1/organisations`)

### `GET /organisations/`
List verified and community partner organisations with search and category filters.
- **Access:** Public
- **Response (200 OK):** Array of `OrganisationOut` objects.

### `POST /organisations/`
Create a new partner organisation profile.
- **Access:** Authenticated Partner
- **Request Body:** `OrganisationCreate` schema.

### `POST /organisations/{id}/verification-request`
Submit legal charter or NGO registration documents to request an official verification badge.
- **Access:** Authenticated Partner (Organisation Member)
- **Request Body:**
  ```json
  {
    "registration_doc_url": "/uploads/trust_deed.pdf",
    "official_letter_url": "/uploads/authorization_letter.pdf",
    "notes": "Registered Public Charitable Trust under TN Societies Act."
  }
  ```
- **Response (201 Created):** `VerificationRequestOut` record with status `pending`.

---

## 4. Collaboration Workspaces & Tasks (`/api/v1/collaborations`)

### `POST /collaborations/`
Create a project workspace for an accepted civic issue.
- **Access:** Verified Partner Organisation
- **Request Body:**
  ```json
  {
    "issue_id": 1,
    "title": "Mylapore Heritage Pond Restoration Initiative",
    "objective": "Clear algae, remediate illegal stormwater inlets, and install safety barriers.",
    "target_date": "2026-11-15T00:00:00Z"
  }
  ```

### `POST /collaborations/{id}/tasks`
Add a milestone task to the collaboration Kanban board.
- **Access:** Workspace Partner Members
- **Request Body:**
  ```json
  {
    "title": "Deploy Earthmover for Weed Extraction",
    "description": "Coordinate equipment entry through North Mada Street gate.",
    "status": "TODO",
    "assigned_to": 3,
    "due_date": "2026-10-25T18:00:00Z"
  }
  ```

### `POST /collaborations/{id}/resources`
Log material or in-kind assets contributed to the initiative.
- **Access:** Workspace Partner Members
- **Request Body:**
  ```json
  {
    "resource_name": "Protective Gloves & Waste Sacks",
    "quantity": "200 sets",
    "monetary_value": 7500.0,
    "status": "COMMITTED"
  }
  ```

---

## 5. Volunteer Opportunities (`/api/v1/volunteers`)

### `GET /volunteers/opportunities`
List open public volunteering events.
- **Access:** Public

### `POST /volunteers/opportunities`
Publish a new volunteer mobilization drive.
- **Access:** Verified Partner
- **Request Body:**
  ```json
  {
    "collaboration_id": 1,
    "title": "Weekend Lake Front Cleanliness Drive",
    "description": "Join us for 3 hours of community cleanup. Refreshments and safety gloves provided.",
    "volunteers_needed": 30,
    "date_and_time": "Sunday, Oct 18, 06:30 AM - 09:30 AM",
    "location": "Chitlapakkam Lake Bund, Chennai"
  }
  ```

### `POST /volunteers/opportunities/{id}/apply`
Register as an active citizen volunteer for an initiative. Enforces capacity quota limit.
- **Access:** Authenticated Citizen
- **Response (200 OK):** Confirmed `VolunteerApplicationOut`.

---

## 6. Administrative Gateway (`/api/v1/admin`)

All administrative endpoints require an account with `role == "admin"`.

### `GET /admin/metrics`
Platform-wide live metrics calculated straight from relational tables.
- **Access:** Admin only
- **Response (200 OK):**
  ```json
  {
    "total_issues": 18,
    "issues_by_status": {
      "REPORTED": 5,
      "IN_PROGRESS": 6,
      "RESOLVED": 7
    },
    "total_partners": 4,
    "verified_partners": 3,
    "pending_verifications": 1,
    "active_collaborations": 3,
    "volunteers_mobilized": 45,
    "average_resolution_days": 4.2
  }
  ```

### `POST /admin/verifications/{id}/review`
Approve or reject a partner organisation verification request.
- **Access:** Admin only
- **Request Body:**
  ```json
  {
    "decision": "approved",
    "admin_notes": "Valid registration certificate verified with registrar directory."
  }
  ```

### `POST /admin/issues/{id}/toggle-hide`
Instantly toggle visibility killswitch on an abusive or flagged issue.
- **Access:** Moderator or Admin
- **Request Body:** `{"is_hidden": true}`

