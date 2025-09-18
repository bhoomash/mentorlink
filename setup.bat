@echo off
echo ========================================
echo Academic Project Manager - Setup Script
echo ========================================
echo.

echo [1/6] Checking Node.js installation...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)
echo ✓ Node.js is installed

echo.
echo [2/6] Installing backend dependencies...
cd backend
call npm install
if %errorlevel% neq 0 (
    echo ERROR: Failed to install backend dependencies
    pause
    exit /b 1
)
echo ✓ Backend dependencies installed

echo.
echo [3/6] Installing frontend dependencies...
cd ../app
call npm install --legacy-peer-deps
if %errorlevel% neq 0 (
    echo ERROR: Failed to install frontend dependencies
    pause
    exit /b 1
)
echo ✓ Frontend dependencies installed

echo.
echo [4/6] Checking MongoDB connection...
echo Please ensure MongoDB is running on localhost:27017
echo Press any key to continue...
pause >nul

echo.
echo [5/6] Starting backend server...
cd ../backend
start "Backend Server" cmd /k "node server.js"
timeout /t 3

echo.
echo [6/6] Starting frontend app...
cd ../app
start "Frontend App" cmd /k "npx expo start"

echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Backend Server: http://localhost:3000
echo Frontend App: Follow Expo instructions
echo.
echo For mobile testing:
echo 1. Install Expo Go app on your phone
echo 2. Scan the QR code from the frontend terminal
echo.
echo Press any key to exit...
pause >nul