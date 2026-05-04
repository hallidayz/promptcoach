@echo off
setlocal
cd /d "%~dp0"
if not exist ".env" (
  echo.
  echo [Prompt Coach] No .env file here. Copy env.example to .env and set BEDROCK_API_KEY and other values.
  echo See README-TEAM.md
  echo.
  pause
  exit /b 1
)
set NODE_ENV=production
if not defined PORT set PORT=3000
echo Starting Prompt Coach at http://localhost:%PORT% ...
node run.cjs
if errorlevel 1 pause
