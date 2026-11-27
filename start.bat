@echo off
title PRO KHS - AI Video Translator & Movie Recap Studio

echo ========================================================
echo   PRO KHS - AI Video Translator & Movie Story Studio
echo ========================================================
echo.

echo Starting Backend Server on http://127.0.0.1:8000 ...
start "PRO KHS Backend" cmd /k "cd backend && venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

echo Starting Frontend Dev Server on http://localhost:3000 ...
start "PRO KHS Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo Both servers started!
echo Frontend: http://localhost:3000
echo Backend API Docs: http://127.0.0.1:8000/docs
echo.
pause
