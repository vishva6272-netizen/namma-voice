# 🚀 Instant Deployment Guide for NAMMA VOICE (நம்ம குரல்)

Your application is now **100% production-ready** for instant deployment. Choose the fastest option that fits your needs:

---

## ⚡ Option 1: Render (Easiest & Free — Both Backend + Frontend)
Render will automatically build and deploy both your **FastAPI Backend** and **React Frontend** using the pre-configured `render.yaml` blueprint.

### Steps (3 minutes):
1. **Push your code to GitHub / GitLab:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit for production deployment"
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
   git push -u origin main
   ```
2. Go to **[dashboard.render.com](https://dashboard.render.com/)** and log in.
3. Click **New +** → Select **Blueprint**.
4. Connect your GitHub repository.
5. Render will detect `render.yaml` and automatically configure:
   - **`namma-voice-backend`**: Python FastAPI Web Service (Free tier, auto-generates secure `SECRET_KEY`).
   - **`namma-voice-frontend`**: React + Vite Static Site (Free tier, auto-linked to backend).
6. Click **Apply**. Your app is live!

---

## 🚂 Option 2: Railway or Fly.io (Single Unified Container)
A multi-stage `Dockerfile` is now configured at the root of the project. It builds the React frontend and serves both the Frontend UI and Backend API from a single container on a single port!

### Steps:
1. Go to **[railway.app](https://railway.app/)** and click **New Project**.
2. Select **Deploy from GitHub repo**.
3. Select this repository. Railway will detect `Dockerfile` and build everything automatically.
4. Add the environment variable:
   - `SECRET_KEY`: `<generate any 32+ character string>` (e.g., `namma_voice_secret_key_prod_2026_super_secure_key`)
5. Railway assigns a public HTTPS URL. Your full app (Frontend + API) is live on that single URL!

---

## ▲ Option 3: Vercel (Frontend) + Render (Backend)

### Part A: Deploy Frontend to Vercel (1 minute)
1. Go to **[vercel.com/new](https://vercel.com/new)** and import your GitHub repo.
2. Configure settings:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Under **Environment Variables**, add:
   - `VITE_API_URL`: Your backend URL (e.g. `https://namma-voice-backend.onrender.com/api/v1`)
4. Click **Deploy**.

*(Alternatively, you can drag and drop the `frontend/dist` folder directly onto [Netlify Drop](https://app.netlify.com/drop) for an instant live frontend in 10 seconds!)*

### Part B: Deploy Backend to Render
1. Go to **[dashboard.render.com](https://dashboard.render.com/)** → **New +** → **Web Service**.
2. Connect your repo, set:
   - **Root Directory**: `backend`
   - **Runtime**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
3. Add Environment Variables:
   - `ENVIRONMENT`: `production`
   - `SECRET_KEY`: (Click generate or type 32+ characters)
   - `ALLOWED_ORIGINS`: Your Vercel frontend URL (e.g., `https://your-app.vercel.app`)
4. Click **Create Web Service**.

---

## 🐳 Option 4: Self-Hosted Docker Compose (VPS / Local Server)
A production `docker-compose.yml` with PostgreSQL is ready.

Run one command on any Linux VM, AWS EC2, DigitalOcean Droplet, or local Docker machine:
```bash
docker compose up -d --build
```
- **App URL**: `http://localhost:8000` (Serves both the React app and `/api/v1`)
- **API Docs**: `http://localhost:8000/docs`
- **Database**: PostgreSQL 15 container with persistent volume.

---

## 📋 Pre-Configured Demo Credentials
Once deployed, log in with any of the pre-seeded accounts:
- **Admin**: `admin@nammavoice.org` / `AdminPassword123!`
- **Partner**: `partner@nammavoice.org` / `PartnerPassword123!`
- **Citizen**: `citizen@nammavoice.org` / `CitizenPassword123!`
- **Moderator**: `moderator@nammavoice.org` / `ModeratorPassword123!`

