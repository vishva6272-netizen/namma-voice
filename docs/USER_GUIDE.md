# NAMMA VOICE (நம்ம குரல்) — Comprehensive User Manual

> **Mission:** Speak Up. Team Up. Make Change. (நம்ம குரல், நம்ம ஊரின் மாற்றம்.)  
> **Applicable Audiences:** Citizens, Partner Organisations, Moderators, and Platform Administrators.

---

## 1. Demo Login Credentials

For demonstration and testing, use the 1-click credential selector on the Login screen (`/login`) or enter:

| Role | Email Address | Password | Intended Use |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@nammavoice.org` | `AdminPassword123!` | System metrics, partner verification approvals, user role management, audit inspection. |
| **Moderator** | `moderator@nammavoice.org` | `ModeratorPassword123!` | Reviewing flagged discussions, hiding inappropriate content, community safety. |
| **Verified Partner** | `partner@nammavoice.org` | `PartnerPassword123!` | Accepting initiatives, managing tasks, logging resources, posting volunteer drives. |
| **Citizen** | `citizen@nammavoice.org` | `CitizenPassword123!` | Reporting civic issues, tracking progress, joining volunteer events, submitting feedback. |

---

## 2. Bilingual Support (English / தமிழ்)

Click the language button (**English / தமிழ்**) in the top navigation bar at any time. The entire application instantly swaps between English and authentic Tamil terminology across:
- Navigation menus and headers
- Action buttons and status badges
- Issue categories (e.g. *திடக்கழிவு மேலாண்மை*, *சாலைகள் மற்றும் குழிகள்*)
- Form placeholders and explanatory callouts

---

## 3. Citizen User Guide

### 3.1 Exploring Community Issues
- Navigate to **Explore Issues** (`/issues`).
- Switch between **List View** and **Interactive Map View** (powered by OpenStreetMap).
- Filter issues by category (e.g., *Roads & Potholes*, *Water Supply*), status (*Reported*, *In Progress*, *Resolved*), or district.
- Click any issue card to view its timeline, photos, and live discussion.

### 3.2 Reporting a Civic Problem
1. Click the primary **Report Issue** button in the header or home hero.
2. Select an accurate civic category from the visual grid.
3. Enter a clear, descriptive title and detailed summary.
4. Provide the locality (e.g., *Mylapore, Ward 124, Chennai*).
5. Specify GPS coordinates manually or click the map to drop a pin.
6. Upload one or more photographic attachments as evidence.
7. *(Optional)* Check **Report Anonymously** if you wish to conceal your display name from the public feed.
8. Click **Submit Report**. You will be redirected to the live issue page.

### 3.3 Tracking Progress & Community Discussion
- On the issue page, check the **Lifecycle Progress Bar** showing the transition through `Reported` → `Verified` → `Triaged` → `In Progress` → `Resolved`.
- Click **Follow Issue** to receive in-app notifications whenever status changes occur.
- Post constructive comments or observations in the community discussion thread.

### 3.4 Volunteering
1. Navigate to **Volunteering** (`/volunteers`).
2. Discover open drives organized by verified partners (e.g., canal cleanups, tree planting drives).
3. Click **Apply as Volunteer** to reserve your spot.
4. Track your active registrations in your **Citizen Dashboard** (`/citizen/dashboard`).

### 3.5 Rating Completed Work
Once an issue transitions to `RESOLVED`, the reporting citizen and verified community members can rate the outcome (1 to 5 stars) and submit a feedback testimonial.

---

## 4. Partner Organisation Guide

### 4.1 Requesting Verification
1. Log in with a partner account and navigate to **Partner Dashboard** (`/partner/dashboard`).
2. In the profile section, upload your legal charter / society registration number.
3. Platform administrators review the request and award the verified badge.

### 4.2 Finding Matched Issues
1. On the **Explore Issues** page or **Partner Dashboard**, view issues flagged with high affinity match scores (e.g. `90% Match`).
2. Click the match badge to inspect the score breakdown (Locality Match, Domain Expertise, Available Resources, Track Record).
3. Click **Accept & Collaborate** to initiate a formal project workspace.

### 4.3 Collaboration Workspace Operations
Inside your workspace (`/partner/collaborations/{id}`):
- **Kanban Task Board:** Create milestone tasks (`TODO`, `IN_PROGRESS`, `DONE`) and assign team members.
- **Resource Log:** Record equipment, tools, and materials contributed (e.g., 200 saplings, JCB excavator).
- **Volunteer Drives:** Publish open recruitment calls for citizen volunteers.
- **Completion Evidence:** Upload before/after photos and submit for community review.

---

## 5. Moderator Guide

- Access **Moderation Queue** (`/admin/moderation`).
- Review public flags submitted by citizens regarding offensive comments or duplicate reports.
- Click **Hide Content** to remove abusive submissions from public indexing without destroying historical audit records.

---

## 6. Platform Administrator Guide

- Access **Admin Console** (`/admin`).
- **Live Metrics:** Inspect total issues, resolution cycle times, volunteer mobilization counts, and partner statistics.
- **Partner Verification Queue (`/admin/verifications`):** Review submitted charters and approve or reject applications with explanatory review notes.
- **User Role Management (`/admin/users`):** View all registered users and adjust roles or access status.
- **System Audit Log (`/admin/audit-logs`):** Inspect an unalterable log of all sensitive state transitions and administrative decisions.

