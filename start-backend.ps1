<#
.SYNOPSIS
    NAMMA VOICE - Start Backend FastAPI Server
    Runs Uvicorn on http://127.0.0.1:8000 with auto-reload.
#>

Write-Host "==========================================================" -ForegroundColor DarkGreen
Write-Host "   Starting NAMMA VOICE FastAPI Backend Server" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor DarkGreen

$ProjectRoot = $PSScriptRoot
$BackendDir = Join-Path $ProjectRoot "backend"
$VenvPython = Join-Path $BackendDir "venv\Scripts\python.exe"

if (-not (Test-Path $VenvPython)) {
    Write-Warning "Virtual environment not detected at backend/venv. Running .\setup.ps1 first is recommended."
    exit 1
}

Push-Location $BackendDir
try {
    Write-Host "Listening on http://127.0.0.1:8000 (OpenAPI docs at http://127.0.0.1:8000/docs)" -ForegroundColor Cyan
    Write-Host "Press Ctrl+C to terminate the server.`n" -ForegroundColor Yellow
    & $VenvPython -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
} finally {
    Pop-Location
}

