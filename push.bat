@echo off
cd /d "%~dp0"
echo ========================================================
echo   Pushing NAMMA VOICE to GitHub
echo ========================================================
"C:\Program Files\Git\cmd\git.exe" push -u origin main
echo.
pause
