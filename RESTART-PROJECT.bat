@echo off
echo ========================================
echo RESTARTING PROJECT WITH MONGODB
echo ========================================
echo.

REM Kill existing node processes
echo Stopping existing servers...
taskkill /F /IM node.exe >nul 2>&1

echo.
echo Starting MongoDB...
net start MongoDB >nul 2>&1

timeout /t 2 /nobreak >nul

echo.
echo Starting Backend Server...
start "Backend Server" cmd /k "cd /d "%~dp0backend" && node server.js"

timeout /t 3 /nobreak >nul

echo.
echo Starting Frontend Server...
start "Frontend Server" cmd /k "cd /d "%~dp0frontend" && node node_modules/vite/bin/vite.js"

echo.
echo ========================================
echo ✓ Project is starting!
echo ========================================
echo.
echo Backend:  http://localhost:5000
echo Frontend: http://localhost:3000
echo.
echo Close this window after servers start.
timeout /t 5
