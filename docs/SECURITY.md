# NAMMA VOICE (நம்ம குரல்) — Security Architecture & Threat Defense

> **Security Posture:** Defense-in-Depth, Zero-Trust RBAC, Principle of Least Privilege

---

## 1. Threat Modeling & Attack Surface

NAMMA VOICE acts as a public civic bridge. Its primary threat surface comprises:
1. **Malicious Content & Defamation:** Bad actors posting abusive, fake, or defamatory reports.
2. **Privilege Escalation:** Citizens attempting to impersonate NGO representatives or grant themselves administrator capabilities.
3. **Malicious File Uploads:** Upload of web shells, SVG polyglot scripts, or oversized binary bombs disguised as photographic evidence.
4. **Data Tampering & SQL Injection:** Manipulating issue lifecycles or bypassing state machines.
5. **IDOR (Insecure Direct Object Reference):** Unauthorised users editing workspaces or tasks belonging to other organisations.

---

## 2. Authentication & Credential Security

### 2.1 Password Storage
- **Algorithm:** Salted `bcrypt` via the native C-extensions (`bcrypt.hashpw` with standard 12 salt rounds).
- **Protection:** Passwords are never logged, echoed, or stored in plaintext. Passwords must satisfy complexity constraints enforced by Pydantic schemas (minimum 8 characters).

### 2.2 Stateless JWT Bearer Tokens
- **Algorithm:** HMAC-SHA256 (`HS256`).
- **Signature:** Signed using a cryptographically random `SECRET_KEY` configured via `.env`.
- **Payload:** Token payload includes subject `sub` (user ID), role `role`, and expiration timestamp `exp`.
- **Expiration:** Default token validity is 24 hours (1440 minutes). Stale tokens are rejected immediately.

---

## 3. Role-Based Access Control (RBAC) Matrix

Access control is enforced at the router dependency level using FastAPI's `Depends(require_role([...]))`:

```python
# app/services/auth_service.py
def require_role(allowed_roles: List[UserRole]):
    def role_checker(current_user: User = Depends(get_current_active_user)) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access forbidden: insufficient role permissions"
            )
        return current_user
    return role_checker
```

### Route-Level Enforcement Rules:
- **`GET /api/v1/issues/`**: Public (allows anonymous community awareness).
- **`POST /api/v1/issues/`**: Restricted to authenticated users (`citizen`, `partner`, `admin`).
- **`PATCH /api/v1/issues/{id}/status`**: Enforces authorized roles (`partner`, `moderator`, `admin`) AND checks if the partner belongs to the assigned collaboration.
- **`POST /api/v1/collaborations/`**: Verified partners or admins only.
- **`POST /api/v1/admin/*`**: Strict `admin` role only.

---

## 4. Multi-Layer File Upload Defense

Image uploads submitted as proof for civic issues or resolution evidence undergo a strict 4-tier validation pipeline:

```mermaid
flowchart LR
    Upload[Incoming Upload] --> CheckExt{Extension in Allowed List?}
    CheckExt -- No --> Reject400[Reject 400 Bad Request]
    CheckExt -- Yes --> CheckSize{File Size <= 5MB?}
    CheckSize -- No --> Reject413[Reject 413 Payload Too Large]
    CheckSize -- Yes --> PillowCheck{Pillow Image.verify?}
    PillowCheck -- Corrupt/Polyglot --> RejectInvalid[Reject 400 Invalid Image]
    PillowCheck -- Valid --> Sanitize[Generate UUIDv4 Filename]
    Sanitize --> Save[Save to Static Directory]
```

1. **Extension Whitelisting:** Only `.jpg`, `.jpeg`, `.png`, and `.webp` are permitted. Dangerous executable extensions (`.php`, `.exe`, `.py`, `.svg`, `.html`) are unconditionally rejected.
2. **Payload Size Capping:** Strict 5 MB maximum file size limit enforced prior to disk write.
3. **Deep Image Verification (`Pillow`):** Uploaded bytes are parsed using `PIL.Image.open()` and validated with `image.verify()`. Any corrupted bytes, file spoofing, or embedded scripts trigger immediate rejection.
4. **Filename Sanitization:** The original client-provided filename is discarded. Files are stored as `<uuid4>.<validated_ext>` to prevent path traversal (`../`) vulnerabilities.

---

## 5. SQL Injection & ORM Query Safety

- All database access is mediated strictly through **SQLAlchemy 2.0 ORM** and parameterized queries.
- Raw string concatenations inside SQL queries are forbidden.
- Pydantic models validate and sanitize all incoming payloads prior to service delivery.

---

## 6. Cross-Site Scripting (XSS) & Content Security

- **React Automatic HTML Escaping:** React treats all interpolated string values as plain text, mitigating DOM-based XSS.
- **No Unsafe Raw HTML:** The application does not use `dangerouslySetInnerHTML`.
- **CORS Whitelisting:** Cross-Origin Resource Sharing is constrained to authorized origins via `CORSMiddleware`.

---

## 7. Audit Trails & Operational Accountability

Every privileged administrative modification is permanently recorded in the immutable `audit_logs` table:
- Partner verification approvals and rejections.
- Content hiding / unhiding actions.
- Issue status force-overrides.
- Account role updates and bans.

