@echo off
cd /d "%~dp0"

echo ===================================================
echo     Starting AI Interview Generator...
echo ===================================================

echo.
echo Starting Application (Port 5001)...

start "AI Server" cmd /k "py app.py"

echo.
echo Server is launching!
echo Opening browser in 3 seconds...
timeout /t 3 /nobreak > nul
start http://localhost:5001

echo.
echo You can view the application at http://localhost:5001
echo Close the black command prompt window to stop the server.
pause
