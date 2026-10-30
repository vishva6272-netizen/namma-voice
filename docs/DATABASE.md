# NAMMA VOICE (நம்ம குரல்) — Database Specification & Schema

> **Platform:** SQLite (Development & Demonstration) / PostgreSQL 15+ (Production)  
> **ORM:** SQLAlchemy 2.0 with Declarative Mappings & Foreign Key Cascades

---

## 1. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--|| USER_PROFILES : "has profile"
    USERS ||--o{ ORGANISATION_MEMBERS : "belongs to"
    USERS ||--o{ ISSUES : "reports"
    USERS ||--o{ ISSUE_COMMENTS : "posts"
    USERS ||--o{ ISSUE_FOLLOWS : "follows"
    USERS ||--o{ VOLUNTEER_APPLICATIONS : "applies"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ AUDIT_LOGS : "triggers"
    USERS ||--o{ FEEDBACK : "submits"

    ORGANISATIONS ||--o{ ORGANISATION_MEMBERS : "has members"
    ORGANISATIONS ||--o{ ORGANISATION_VERIFICATION_REQUESTS : "submits verification"
    ORGANISATIONS ||--o{ COLLABORATION_INVITATIONS : "invited to"
    ORGANISATIONS ||--o{ COLLABORATION_MEMBERS : "participates in"
    ORGANISATIONS ||--o{ VOLUNTEER_OPPORTUNITIES : "hosts"

    ISSUE_CATEGORIES ||--o{ ISSUES : "categorizes"

    ISSUES ||--o{ ISSUE_ATTACHMENTS : "contains"
    ISSUES ||--o{ ISSUE_STATUS_HISTORY : "tracks transitions"
    ISSUES ||--o{ ISSUE_COMMENTS : "has discussion"
    ISSUES ||--o{ ISSUE_FOLLOWS : "subscribed by"
    ISSUES ||--o{ CONTENT_FLAGS : "moderation flags"
    ISSUES ||--o{ FEEDBACK : "rated by citizens"
    ISSUES ||--o{ COLLABORATIONS : "collaborated on"

    COLLABORATIONS ||--o{ COLLABORATION_MEMBERS : "staffed by"
    COLLABORATIONS ||--o{ COLLABORATION_INVITATIONS : "issues"
    COLLABORATIONS ||--o{ TASKS : "tracks"
    COLLABORATIONS ||--o{ RESOURCE_CONTRIBUTIONS : "utilizes"
    COLLABORATIONS ||--o{ VOLUNTEER_OPPORTUNITIES : "organizes"
```

---

## 2. Relational Schema Reference

### 2.1 Identity & Access Management

#### `users`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | Internal unique user identifier |
| `email` | String(255) | Unique, Index, Not Null | Normalized login email address |
| `hashed_password`| String(255) | Not Null | Salted bcrypt hash ($2b$12$) |
| `role` | Enum / String(30) | Default: `'citizen'` | `'citizen'`, `'partner'`, `'moderator'`, `'admin'` |
| `is_active` | Boolean | Default: `True` | Whether the account is permitted to login |
| `is_verified` | Boolean | Default: `False` | Email / Identity verification flag |
| `created_at` | DateTime(UTC)| Default: `utcnow` | Account registration timestamp |
| `updated_at` | DateTime(UTC)| Default: `utcnow` | Last credential or state update |

#### `user_profiles`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | Profile identifier |
| `user_id` | Integer | FK(`users.id`, CASCADE), Unique | Owning user account |
| `full_name` | String(150) | Not Null | Display name (e.g., "Karthik Subramanian") |
| `phone_number` | String(30) | Nullable | Optional contact phone |
| `district` | String(100) | Default: `'Chennai'` | Primary Tamil Nadu district |
| `preferred_lang`| String(10) | Default: `'en'` | Interface preference (`'en'` or `'ta'`) |
| `bio` | Text | Nullable | Public bio or community background |
| `skills` | Text | Nullable | Comma-separated list of volunteer skills |

---

### 2.2 Organizations & Verifications

#### `organisations`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | Organisation identifier |
| `name` | String(255) | Unique, Index, Not Null | Full legal or working title |
| `org_type` | String(50) | Not Null | `'ngo'`, `'college'`, `'business'`, `'volunteer_group'` |
| `registration_number`| String(100)| Nullable | Trust/Society/CIN registration number |
| `description` | Text | Nullable | Mission, activities, and operational background |
| `website` | String(255) | Nullable | Official web address |
| `contact_email`| String(255)| Not Null | Primary coordination email |
| `contact_phone`| String(50) | Nullable | Primary telephone |
| `districts_served`| Text | Nullable | Comma-separated list of served Tamil Nadu districts |
| `categories_handled`| Text | Nullable | Comma-separated list of issue categories supported |
| `resources_available`| Text | Nullable | Inventory of available tools, vehicles, equipment |
| `is_verified` | Boolean | Default: `False` | Official verification badge status |
| `verified_at` | DateTime | Nullable | Timestamp of administrator verification |
| `created_at` | DateTime(UTC)| Default: `utcnow` | Profile creation timestamp |

#### `organisation_members`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | Membership record |
| `org_id` | Integer | FK(`organisations.id`, CASCADE) | Associated organisation |
| `user_id` | Integer | FK(`users.id`, CASCADE) | User assigned to organisation |
| `role` | String(50) | Default: `'member'` | `'admin'`, `'coordinator'`, `'member'` |
| `created_at` | DateTime(UTC)| Default: `utcnow` | Assignment date |

#### `organisation_verification_requests`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | Request identifier |
| `org_id` | Integer | FK(`organisations.id`, CASCADE) | Target organisation |
| `status` | String(30) | Default: `'pending'` | `'pending'`, `'approved'`, `'rejected'` |
| `registration_doc_url`| String(500)| Nullable | Path to certificate or charter proof |
| `official_letter_url` | String(500)| Nullable | Path to authorisation letter proof |
| `notes` | Text | Nullable | Applicant remarks for administrator review |
| `admin_notes` | Text | Nullable | Rejection rationale or review notes |
| `reviewed_by` | Integer | FK(`users.id`, SET NULL) | Administrator user ID |
| `created_at` | DateTime(UTC)| Default: `utcnow` | Submission timestamp |
| `reviewed_at` | DateTime(UTC)| Nullable | Decision timestamp |

---

### 2.3 Civic Issues & Engagement

#### `issue_categories`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | Category identifier |
| `slug` | String(50) | Unique, Index, Not Null | URL slug (e.g., `'waste-management'`) |
| `name_en` | String(100) | Not Null | English title (e.g., "Solid Waste Management") |
| `name_ta` | String(150) | Not Null | Tamil title (e.g., "திடக்கழிவு மேலாண்மை") |
| `description` | Text | Nullable | Scope and guidance notes |
| `icon_name` | String(50) | Default: `'AlertCircle'` | Lucide icon identifier |
| `is_active` | Boolean | Default: `True` | Active status toggle |

#### `issues`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | Issue identifier |
| `title` | String(255) | Index, Not Null | Concise problem summary |
| `description` | Text | Not Null | Detailed description with context |
| `category_id` | Integer | FK(`issue_categories.id`) | Assigned problem category |
| `reporter_id` | Integer | FK(`users.id`, SET NULL) | Reporting citizen (null if deleted) |
| `is_anonymous` | Boolean | Default: `False` | Hides citizen identity from public views |
| `status` | String(30) | Default: `'REPORTED'`, Index | 8-stage state machine status |
| `priority` | String(20) | Default: `'MEDIUM'` | `'LOW'`, `'MEDIUM'`, `'HIGH'`, `'CRITICAL'` |
| `locality` | String(150) | Index, Not Null | Ward, neighborhood, or village name |
| `district` | String(100) | Default: `'Chennai'`, Index | District name |
| `pincode` | String(10) | Nullable | Indian Postal Index Number (PIN) |
| `latitude` | Float | Nullable | WGS84 GPS Latitude coordinate |
| `longitude` | Float | Nullable | WGS84 GPS Longitude coordinate |
| `is_hidden` | Boolean | Default: `False` | Moderator visibility killswitch |
| `created_at` | DateTime(UTC)| Default: `utcnow`, Index | Submission timestamp |
| `updated_at` | DateTime(UTC)| Default: `utcnow` | Last state transition or edit |

#### `issue_attachments`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | Attachment identifier |
| `issue_id` | Integer | FK(`issues.id`, CASCADE) | Associated civic issue |
| `file_url` | String(500) | Not Null | Local upload URI or CDN URL |
| `file_type` | String(50) | Default: `'image/jpeg'` | MIME type |
| `caption` | String(255) | Nullable | Supporting label |
| `attachment_phase`| String(30)| Default: `'INITIAL'` | `'INITIAL'`, `'PROGRESS'`, `'COMPLETION'` |
| `uploaded_at` | DateTime(UTC)| Default: `utcnow` | Upload timestamp |

#### `issue_status_history`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | History audit record |
| `issue_id` | Integer | FK(`issues.id`, CASCADE) | Subject issue |
| `from_status`| String(30) | Nullable | Previous lifecycle state |
| `to_status` | String(30) | Not Null | New lifecycle state |
| `comment` | Text | Nullable | Rationale or action summary |
| `changed_by_id`| Integer | FK(`users.id`, SET NULL) | Actor who triggered transition |
| `created_at` | DateTime(UTC)| Default: `utcnow` | Transition timestamp |

---

### 2.4 Collaboration Workspaces, Tasks & Volunteering

#### `collaborations`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | Collaboration initiative identifier |
| `issue_id` | Integer | FK(`issues.id`, CASCADE) | Target community issue |
| `title` | String(255) | Not Null | Project title (e.g., "Mylapore Clean-Up Drive")|
| `objective` | Text | Nullable | Targeted tangible outcome |
| `status` | String(30) | Default: `'PLANNING'` | `'PLANNING'`, `'IN_PROGRESS'`, `'COMPLETED'` |
| `target_date` | DateTime | Nullable | Target completion milestone |
| `lead_org_id` | Integer | FK(`organisations.id`) | Primary accountable partner organization |
| `created_at` | DateTime(UTC)| Default: `utcnow` | Creation timestamp |

#### `tasks`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | Task identifier |
| `collaboration_id`| Integer | FK(`collaborations.id`, CASCADE) | Parent collaboration workspace |
| `title` | String(255) | Not Null | Action item (e.g., "Coordinate JCB Excavator")|
| `description` | Text | Nullable | Detailed specifications |
| `status` | String(30) | Default: `'TODO'` | `'TODO'`, `'IN_PROGRESS'`, `'DONE'` |
| `assigned_to` | Integer | FK(`users.id`, SET NULL) | Team member assignee |
| `due_date` | DateTime | Nullable | Target completion date |
| `created_at` | DateTime(UTC)| Default: `utcnow` | Task creation timestamp |

#### `resource_contributions`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | Contribution record |
| `collaboration_id`| Integer | FK(`collaborations.id`, CASCADE) | Associated workspace |
| `org_id` | Integer | FK(`organisations.id`) | Contributing partner organisation |
| `resource_name`| String(150) | Not Null | e.g., "50 Native Tree Saplings & Soil" |
| `quantity` | String(100) | Not Null | Quantity and metric units (e.g., "50 units") |
| `monetary_value`| Float | Nullable | Estimated value in Indian Rupees (₹) |
| `status` | String(30) | Default: `'COMMITTED'` | `'COMMITTED'`, `'DELIVERED'`, `'UTILIZED'` |
| `created_at` | DateTime(UTC)| Default: `utcnow` | Logged timestamp |

#### `volunteer_opportunities`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | Opportunity identifier |
| `collaboration_id`| Integer | FK(`collaborations.id`, CASCADE) | Associated collaboration workspace |
| `org_id` | Integer | FK(`organisations.id`) | Sponsoring partner organisation |
| `title` | String(255) | Not Null | Role title (e.g., "Weekend Canal Cleanup Crew") |
| `description` | Text | Not Null | Responsibilities, timing, safety gear needed |
| `volunteers_needed`| Integer | Default: `10` | Maximum capacity quota |
| `volunteers_registered`| Integer | Default: `0` | Live registered volunteer count |
| `date_and_time`| String(150)| Nullable | Human-readable schedule |
| `location` | String(255) | Nullable | Gathering coordinates or landmark |
| `status` | String(30) | Default: `'OPEN'` | `'OPEN'`, `'FULL'`, `'COMPLETED'` |
| `created_at` | DateTime(UTC)| Default: `utcnow` | Opportunity creation timestamp |

#### `volunteer_applications`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | Application identifier |
| `opportunity_id`| Integer | FK(`volunteer_opportunities.id`, CASCADE) | Target opportunity |
| `user_id` | Integer | FK(`users.id`, CASCADE) | Enrolled citizen user |
| `status` | String(30) | Default: `'REGISTERED'` | `'REGISTERED'`, `'CONFIRMED'`, `'ATTENDED'` |
| `applied_at` | DateTime(UTC)| Default: `utcnow` | Registration timestamp |

---

### 2.5 Citizen Feedback & Administrative Audit

#### `feedback`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | Feedback identifier |
| `issue_id` | Integer | FK(`issues.id`, CASCADE) | Target civic issue |
| `user_id` | Integer | FK(`users.id`, CASCADE) | Submitting citizen |
| `rating` | Integer | Check(rating between 1 and 5) | Community satisfaction rating |
| `comments` | Text | Nullable | Public testimonial or quality remarks |
| `created_at` | DateTime(UTC)| Default: `utcnow` | Feedback submission date |

#### `audit_logs`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, Auto-increment | Immutable audit record |
| `user_id` | Integer | FK(`users.id`, SET NULL) | Actor who initiated action |
| `action` | String(100) | Not Null | Verb (e.g., `PARTNER_VERIFIED`, `ISSUE_HIDDEN`)|
| `target_entity`| String(100) | Not Null | Target table (e.g., `organisations`, `issues`) |
| `target_id` | Integer | Nullable | ID of modified entity |
| `details` | Text | Nullable | JSON payload of before/after changes |
| `ip_address` | String(50) | Nullable | Client IP address for security logging |
| `created_at` | DateTime(UTC)| Default: `utcnow` | Immutable timestamp |

---

## 3. Seed Data Summary

The local development database (`namma_voice.db`) is pre-populated with realistic Tamil Nadu civic records:
- **10 Bilingual Issue Categories:** Solid Waste Management, Roads & Potholes, Water Supply & Contamination, Street Lighting, Drainage & Flooding, Public Health & Sanitation, Green Spaces & Parks, Stray Animal Welfare, Air & Noise Pollution, Public Infrastructure.
- **5 Multi-Role Accounts:** Administrator, Moderator, Verified Partner, Unverified Partner, Active Citizen.
- **4 Realistically Modeled Organisations:** Clean Chennai Foundation, Tamil Nadu River Restorers, Pasumai Thamizhagam, Kovai Citizen Care.
- **Realistic Chennai Issues & Workspaces:** Ranging across Mylapore, Adyar, Velachery, T. Nagar, and Guindy with authentic GPS coordinates and collaboration boards.

