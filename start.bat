@echo off
setlocal enabledelayedexpansion
title VEYRO Studio Launcher

cd /d "%~dp0"

echo ============================================
echo   VEYRO - Create Without Limits (Local MVP)
echo ============================================
echo.

if not exist "backend\.venv\Scripts\python.exe" (
    echo [1/4] Creating Python virtual environment...
    python -m venv backend\.venv
    if errorlevel 1 (
        echo ERROR: Python 3.10+ is required and must be on PATH.
        pause
        exit /b 1
    )
    echo [2/4] Installing backend dependencies...
    backend\.venv\Scripts\pip install -r backend\requirements.txt
)

if not exist "frontend\node_modules" (
    echo [3/4] Installing frontend dependencies...
    pushd frontend
    call npm install
    popd
)

echo [4/4] Starting VEYRO Backend (port 8000) and Frontend (port 5173)...
start "VEYRO Backend" cmd /k "cd /d %~dp0backend && .venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000"
timeout /t 2 /nobreak >nul
start "VEYRO Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

timeout /t 3 /nobreak >nul
start http://localhost:5173

echo.
echo VEYRO is starting!
echo   Frontend: http://localhost:5173
echo   Backend:  http://127.0.0.1:8000/docs
echo.
pause
