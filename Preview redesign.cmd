@echo off
setlocal
cd /d "%~dp0"
if not exist "dist\sw.js" (
  call npm run build
  if errorlevel 1 (pause & exit /b 1)
)
echo Opening Energy Fit Tracker. Close this window to stop the local preview.
call npm run preview -- --host 127.0.0.1 --port 4187 --strictPort --open /Energy-Fit-Tracker/
if errorlevel 1 pause
