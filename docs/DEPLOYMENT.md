
K# NAMMA VOICE (நம்ம குரல்) — Deployment & Operations Manual

> **Target Environments:** Local Windows 10/11, macOS, Linux, and Cloud Containers (Docker / Ubuntu / PostgreSQL)

---

## 1. Quick Local Start (Windows 10/11)

### Prerequisites
- **Python 3.10+** (Added to PATH)
- **Node.js 18+ & npm** (Added to PATH)
- **Git**

### Automated One-Click Setup
In your PowerShell console (run as regular user or administrator):

```powershell
# 1. Clone or navigate to the repository
cd "c:\Users\Deepak\OneDrive\Attachments\Desktop\namma voice"

# 2. Execute the automated setup and seed script
.\setup.ps1
```

The script will:
1. Verify Python & Node runtimes.
2. Create and activate a Python virtual environment at `backend/venv`.
3. Install backend Python dependencies (`fastapi`, `uvicorn`, `sqlalchemy`, `bcrypt`, etc.).
4. Run the database seed script to populate realistic Tamil Nadu civic data in `backend/namma_voice.db`.
5. Install frontend npm dependencies.

### Launching the Application
Open two separate PowerShell terminal tabs:

**Terminal 1 (Backend API):**
```powershell
.\start-backend.ps1
```
> *API available at: `http://localhost:8000` | OpenAPI Docs at: `http://localhost:8000/docs`*

**Terminal 2 (Frontend Client):**
```powershell
.\start-frontend.ps1
```
> *Web App available at: `http://localhost:5173`*

---

## 2. Manual Local Setup (macOS / Linux)

### Backend Setup:
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt

# Run initial seed
python -m app.utils.seed_data

# Start server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Setup:
```bash
cd frontend
npm install
npm run dev -- --host
```

---

## 3. Production Environment Configuration

Create a `.env` file in the project root or configure environment variables directly in your container runner:

| Variable Name | Default Value | Description |
| :--- | :--- | :--- |
| `ENVIRONMENT` | `development` | Set to `production` in live environments |
| `DEBUG` | `False` | Disables debug logs and detailed traceback in API |
| `SECRET_KEY` | *(Must be provided)* | 64+ char random hex string for JWT signing |
| `DATABASE_URL` | `sqlite:///./namma_voice.db` | PostgreSQL URI: `postgresql+psycopg2://user:pass@host:5432/namma_db` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `1440` | JWT token lifetime (24 hours) |
| `ALLOWED_ORIGINS` | `http://localhost:5173` | Comma-separated CORS allowed domains (e.g. `https://nammavoice.org`) |
| `UPLOAD_DIR` | `./uploads` | Persistent directory for validated photographic evidence |
| `MAX_FILE_SIZE_MB` | `5` | Maximum permissible file upload size in MB |

---

## 4. Production Container Deployment (Docker Compose)

### `docker-compose.yml` Example:

```yaml
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    container_name: namma_voice_postgres
    restart: always
    environment:
      POSTGRES_USER: namma_user
      POSTGRES_PASSWORD: namma_secure_password
      POSTGRES_DB: namma_voice_db
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: namma_voice_backend
    restart: always
    depends_on:
      - db
    environment:
      - DATABASE_URL=postgresql+psycopg2://namma_user:namma_secure_password@db:5432/namma_voice_db
      - SECRET_KEY=replace_with_high_entropy_production_secret_key_minimum_64_bytes
      - ENVIRONMENT=production
      - DEBUG=False
      - ALLOWED_ORIGINS=https://nammavoice.org
    volumes:
      - uploads_data:/app/uploads
    ports:
      - "8000:8000"

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: namma_voice_frontend
    restart: always
    ports:
      - "80:80"
      - "443:443"
    depends_on:
      - backend

volumes:
  postgres_data:
  uploads_data:
```

---

## 5. Linux Production Server (Ubuntu 22.04 LTS + Nginx + Systemd)

### Systemd Service (`/etc/systemd/system/nammavoice.service`):
```ini
[Unit]
Description=NAMMA VOICE FastAPI Backend Service
After=network.target

[Service]
User=www-data
Group=www-data
WorkingDirectory=/var/www/nammavoice/backend
EnvironmentFile=/var/www/nammavoice/.env
ExecStart=/var/www/nammavoice/backend/venv/bin/gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker -b 127.0.0.1:8000

[Install]
WantedBy=multi-user.target
```

### Nginx Reverse Proxy Block:
```nginx
server {
    server_name nammavoice.org www.nammavoice.org;

    # Frontend Single Page App
    location / {
        root /var/www/nammavoice/frontend/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # API Gateway
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Uploads Static Assets
    location /uploads/ {
        alias /var/www/nammavoice/backend/uploads/;
        expires 30d;
        add_header Cache-Control "public, no-transform";
    }
}
```

