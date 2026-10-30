<#
.SYNOPSIS
    NAMMA VOICE - Automated Development Environment Setup Script
    Sets up Python virtual environment, installs backend dependencies,
    initializes the database with realistic seed data, and installs frontend dependencies.
#>

Write-Host "==========================================================" -ForegroundColor DarkGreen
Write-Host "   NAMMA VOICE (நம்ம குரல்) - Setup & Initialization" -ForegroundColor Green
Write-Host "   Speak Up. Team Up. Make Change." -ForegroundColor DarkCyan
Write-Host "==========================================================" -ForegroundColor DarkGreen

$ProjectRoot = $PSScriptRoot
$BackendDir = Join-Path $ProjectRoot "backend"
$FrontendDir = Join-Path $ProjectRoot "frontend"

# 1. Verify Prerequisites
Write-Host "`n[1/4] Checking environment prerequisites..." -ForegroundColor Yellow

# Check Python
$PythonCmd = Get-Command python -ErrorAction SilentlyContinue
if (-not $PythonCmd) {
    Write-Error "Python 3 is not found in PATH. Please install Python 3.10+ from python.org."
    exit 1
}
$PythonVersion = & python --version
Write-Host "  Found: $PythonVersion" -ForegroundColor Green

# Check Node.js
$NodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $NodeCmd) {
    Write-Error "Node.js is not found in PATH. Please install Node.js 18+ from nodejs.org."
    exit 1
}
$NodeVersion = & node --version
Write-Host "  Found: Node $NodeVersion" -ForegroundColor Green

# Check npm
$NpmCmd = Get-Command npm -ErrorAction SilentlyContinue
if (-not $NpmCmd) {
    Write-Error "npm is not found in PATH."
    exit 1
}

# 2. Setup Backend Virtual Environment & Dependencies
Write-Host "`n[2/4] Setting up Python backend virtual environment..." -ForegroundColor Yellow
$VenvDir = Join-Path $BackendDir "venv"
$VenvPython = Join-Path $VenvDir "Scripts\python.exe"

if (-not (Test-Path $VenvDir)) {
    Write-Host "  Creating virtual environment at backend/venv..." -ForegroundColor Cyan
    & python -m venv $VenvDir
} else {
    Write-Host "  Virtual environment already exists at backend/venv." -ForegroundColor Cyan
}

Write-Host "  Installing/Updating backend Python dependencies..." -ForegroundColor Cyan
& $VenvPython -m pip install --quiet --upgrade pip
& $VenvPython -m pip install --quiet -r (Join-Path $BackendDir "requirements.txt")

# Ensure uploads directory exists
$UploadsDir = Join-Path $BackendDir "uploads"
if (-not (Test-Path $UploadsDir)) {
    New-Item -ItemType Directory -Path $UploadsDir | Out-Null
}

# 3. Initialize & Seed Database
Write-Host "`n[3/4] Initializing and seeding database with Tamil Nadu civic data..." -ForegroundColor Yellow
Push-Location $BackendDir
try {
    & $VenvPython -m app.utils.seed_data
    Write-Host "  Database seed completed successfully." -ForegroundColor Green
} finally {
    Pop-Location
}

# 4. Setup Frontend Dependencies
Write-Host "`n[4/4] Installing frontend npm packages..." -ForegroundColor Yellow
Push-Location $FrontendDir
try {
    & npm install
    Write-Host "  Frontend dependencies installed successfully." -ForegroundColor Green
} finally {
    Pop-Location
}

Write-Host "`n==========================================================" -ForegroundColor DarkGreen
Write-Host "   Setup complete! NAMMA VOICE is ready to run." -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor DarkGreen
Write-Host "`nTo start the application:"
Write-Host "  1. Terminal 1 (Backend):" -ForegroundColor Cyan
Write-Host "     .\start-backend.ps1" -ForegroundColor White
Write-Host "  2. Terminal 2 (Frontend):" -ForegroundColor Cyan
Write-Host "     .\start-frontend.ps1" -ForegroundColor White
Write-Host "`nAccess the platform in your browser:"
Write-Host "  Frontend:  http://localhost:5173" -ForegroundColor Green
Write-Host "  API Docs:  http://localhost:8000/docs" -ForegroundColor Green
Write-Host "`nDefault Test Accounts (Password: as specified in README):"
Write-Host "  - Admin:    admin@nammavoice.org       (AdminPassword123!)"
Write-Host "  - Partner:  partner@nammavoice.org     (PartnerPassword123!)"
Write-Host "  - Citizen:  citizen@nammavoice.org     (CitizenPassword123!)"
Write-Host "  - Moderator:moderator@nammavoice.org   (ModeratorPassword123!)"
Write-Host ""

