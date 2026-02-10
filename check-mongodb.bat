@echo off
echo ========================================
echo Checking MongoDB Service Status
echo ========================================
sc query MongoDB | find "RUNNING"
if %errorlevel% == 0 (
    echo MongoDB is RUNNING! ✓
    echo.
    echo Your project should now work properly.
    echo Open http://localhost:3000 in your browser
) else (
    echo MongoDB is NOT running
    echo.
    echo Starting MongoDB service...
    net start MongoDB
    if %errorlevel% == 0 (
        echo MongoDB started successfully! ✓
        echo Open http://localhost:3000 in your browser
    ) else (
        echo Failed to start MongoDB.
        echo Please run this script as Administrator.
    )
)
echo.
pause
