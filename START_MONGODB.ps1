# Start MongoDB Service
# Run this script as Administrator

Write-Host "Starting MongoDB service..." -ForegroundColor Green

try {
    net start MongoDB
    Write-Host "MongoDB started successfully!" -ForegroundColor Green
    Write-Host "You can now run: npm run dev in the backend folder" -ForegroundColor Cyan
} catch {
    Write-Host "Failed to start MongoDB service." -ForegroundColor Red
    Write-Host "Make sure MongoDB is installed and you're running as Administrator" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "To install MongoDB, visit: https://www.mongodb.com/try/download/community" -ForegroundColor Cyan
}
