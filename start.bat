@echo off
title HealthLens AI - Startup
color 0A

echo ==========================================
echo   HealthLens AI  -  Starting...
echo ==========================================
echo.

:: Check for Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python is not installed or not in PATH.
    echo Download from https://www.python.org/downloads/
    pause
    exit /b 1
)

:: Check for Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Download from https://nodejs.org/
    pause
    exit /b 1
)

echo [1/4] Setting up Python virtual environment...
cd /d "%~dp0backend"

if not exist venv (
    python -m venv venv
    echo      Virtual environment created.
) else (
    echo      Virtual environment already exists.
)

echo.
echo [2/4] Installing Python dependencies...
call venv\Scripts\activate.bat
pip install -r requirements.txt -q
echo      Done.

:: Check .env and Gemini key
if not exist .env (
    echo.
    echo [WARN] .env file not found! Copying from .env.example...
    copy .env.example .env >nul
)

findstr /C:"your_gemini_api_key_here" .env >nul
if not errorlevel 1 (
    echo.
    echo =========================================================
    echo  ACTION REQUIRED: Set your Gemini API key in backend\.env
    echo  Get a free key at: https://aistudio.google.com/app/apikey
    echo  Edit: backend\.env  and replace 'your_gemini_api_key_here'
    echo =========================================================
    echo.
    pause
)

echo.
echo [3/4] Installing frontend dependencies...
cd /d "%~dp0frontend"
if not exist node_modules (
    npm install --silent
    echo      Done.
) else (
    echo      node_modules already exists, skipping.
)

echo.
echo [4/4] Starting servers...
echo.
echo   Backend API  ^>^> http://localhost:8000
echo   API Docs     ^>^> http://localhost:8000/api/docs
echo   Frontend App ^>^> http://localhost:5173
echo.
echo   Note: Frontend proxies API calls through Vite - no CORS issues!
echo.

:: Start backend in a new window
start "HealthLens Backend" cmd /k "cd /d "%~dp0backend" && venv\Scripts\activate && uvicorn main:app --reload --port 8000"

:: Wait a moment then start frontend
timeout /t 3 /nobreak >nul
start "HealthLens Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

:: Open browser after a few seconds
timeout /t 5 /nobreak >nul
start http://localhost:5173

echo.
echo Both servers started in separate windows.
echo This window can be closed.
echo.
pause
