<#
.SYNOPSIS
    NAMMA VOICE - Start Frontend Vite Development Server
    Runs Vite development server on http://localhost:5173
#>

Write-Host "==========================================================" -ForegroundColor DarkGreen
Write-Host "   Starting NAMMA VOICE React + Vite Frontend" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor DarkGreen

$ProjectRoot = $PSScriptRoot
$FrontendDir = Join-Path $ProjectRoot "frontend"

Push-Location $FrontendDir
try {
    Write-Host "Launching Vite development server..." -ForegroundColor Cyan
    Write-Host "Local UI: http://localhost:5173" -ForegroundColor Green
    Write-Host "Press Ctrl+C to terminate the dev server.`n" -ForegroundColor Yellow
    & npm run dev
} finally {
    Pop-Location
}

